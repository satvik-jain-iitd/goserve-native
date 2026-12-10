import { test } from "node:test";
import assert from "node:assert/strict";
import { readWasteOrders, WASTE_ORDER_COLS } from "./wasteOrders";

type Row = Record<string, unknown>;
type Answer = { data?: unknown; error?: unknown; throws?: boolean };
/** Records every call per table; answers each table with its rows, its error, or a throw. Rows are as the server would give them. */
function fake(t: { orders?: Answer; order_events?: Answer }) {
  const asked: string[] = [];
  const from = (name: string) => {
    asked.push(name);
    const a = (t as Record<string, Answer>)[name] ?? { data: [] };
    const q = {
      select: (cols: string) => (asked.push(`select ${cols}`), q),
      eq: (k: string, v: unknown) => (asked.push(`${k}=${v}`), q),
      in: (k: string, vs: unknown[]) => (asked.push(`${k} in ${vs.join(",")}`), q),
      gte: (k: string, v: unknown) => (asked.push(`${k}>=${v}`), q),
      lt: (k: string, v: unknown) => (asked.push(`${k}<${v}`), q),
      range: (a0: number, b: number) => (asked.push(`range ${a0}-${b}`), q),
      order: (k: string, o?: { ascending?: boolean }) => (asked.push(`order ${k} ${o?.ascending === false ? "desc" : "asc"}`), q),
      then: (ok: (r: unknown) => unknown, bad?: (e: unknown) => unknown) =>
        (a.throws ? Promise.reject(new Error("network")) : Promise.resolve({ data: a.data ?? null, error: a.error ?? null })).then(ok, bad),
    };
    return q;
  };
  return { client: { from } as never, asked };
}
const order = (o: Row = {}): Row => ({
  id: "o1", kitchen_id: "k1", status: "delivered", created_at: "2026-12-03T12:50:00+05:30", delivered_at: "2026-12-03T13:40:00+05:30",
  cancelled_by: null, cancel_reason: null,
  items: [{ menu_item_id: "d-dal", name: "Dal Tadka", qty: 2, price_paise: 18000 }], ...o,
});
const ev = (order_id: string, event: string, hhmm: string) => ({ order_id, event, created_at: `2026-12-03T${hhmm}:00+05:30` });
const FROM = "2026-12-03T00:00:00+05:30", TO = "2026-12-05T00:00:00+05:30";

test("orders of one kitchen in a span", async () => {
  const f = fake({ orders: { data: [order(), order({ id: "o2", created_at: "2026-12-03T19:00:00+05:30" })] }, order_events: { data: [] } });
  const got = await readWasteOrders("k1", FROM, TO, f.client);
  for (const a of ["orders", `select ${WASTE_ORDER_COLS}`, "kitchen_id=k1", `created_at>=${FROM}`, `created_at<${TO}`, "range 0-999"]) assert.ok(f.asked.includes(a), a);
  assert.equal(got?.length, 2);
  assert.deepEqual(got?.[0], {
    orderId: "o1", kitchenId: "k1", status: "delivered", placedAt: "2026-12-03T12:50:00+05:30", deliveredAt: "2026-12-03T13:40:00+05:30",
    cookedAt: null, cancelledAt: null, cancelledBy: null, reasonCode: null, lines: [{ dishId: "d-dal", name: "Dal Tadka", qty: 2 }],
  });
});

test("no personal column is asked", async () => {
  const f = fake({ orders: { data: [order()] }, order_events: { data: [] } });
  await readWasteOrders("k1", FROM, TO, f.client);
  const text = f.asked.join(" ");
  for (const col of ["customer_name", "customer_phone", "address", "drop_lat", "drop_lng", "instructions", "pin_code"]) assert.equal(text.includes(col), false, col);
});

test("the cooking stamp is the first preparing or ready event", async () => {
  const f = fake({
    orders: { data: [order({ status: "cancelled", delivered_at: null, cancelled_by: "kitchen" })] },
    order_events: { data: [ev("o1", "order.preparing", "13:05"), ev("o1", "order.ready", "13:18"), ev("o1", "order.cancelled", "13:20")] },
  });
  const got = await readWasteOrders("k1", FROM, TO, f.client);
  assert.equal(got?.[0].cookedAt, "2026-12-03T13:05:00+05:30");
  assert.equal(got?.[0].cancelledAt, "2026-12-03T13:20:00+05:30");
  assert.equal(got?.[0].cancelledBy, "kitchen");
  for (const a of ["order_events", "select order_id, event, created_at", "order_id in o1", "event in order.preparing,order.ready,order.cancelled", "order created_at asc"]) assert.ok(f.asked.includes(a), a);
});

test("only the fixed refusal word becomes a code", async () => {
  const read = async (cancel_reason: string) =>
    (await readWasteOrders("k1", FROM, TO, fake({ orders: { data: [order({ status: "cancelled", cancel_reason })] }, order_events: { data: [] } }).client))?.[0];
  assert.equal((await read("refused_at_door"))?.reasonCode, "refused_at_door");
  const other = await read("gas khatam");
  assert.equal(other?.reasonCode, null);
  assert.equal(JSON.stringify(other).includes("gas khatam"), false);
});

test("a failed read is no answer", async () => {
  const ok = { data: [order()] };
  assert.equal(await readWasteOrders("k1", FROM, TO, fake({ orders: { error: { message: "x" } }, order_events: { data: [] } }).client), null);
  assert.equal(await readWasteOrders("k1", FROM, TO, fake({ orders: ok, order_events: { error: { message: "x" } } }).client), null);
  assert.equal(await readWasteOrders("k1", FROM, TO, fake({ orders: { throws: true } }).client), null);
  assert.equal(await readWasteOrders("k1", FROM, TO, fake({ orders: ok, order_events: { throws: true } }).client), null);
});

test("data with an error at the same time is no answer", async () => {
  assert.equal(await readWasteOrders("k1", FROM, TO, fake({ orders: { data: [order()], error: { message: "x" } }, order_events: { data: [] } }).client), null);
  assert.equal(await readWasteOrders("k1", FROM, TO, fake({ orders: { data: [order()] }, order_events: { data: [ev("o1", "order.ready", "13:18")], error: { message: "x" } } }).client), null);
});
