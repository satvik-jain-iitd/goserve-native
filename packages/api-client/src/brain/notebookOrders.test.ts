import { test } from "node:test";
import assert from "node:assert/strict";
import { readNotebookOrders } from "./notebookOrders";
import { fakeDb } from "./testFake";

const FROM = "2026-12-11T00:00:00+05:30", TO = "2026-12-12T00:00:00+05:30";
const order = (id: string, kitchen_id: string, created_at: string) => ({
  id, kitchen_id, status: "delivered", created_at, promised_at: "2026-12-11T13:45:00+05:30", total_paise: 36000, items: [{ qty: 2 }, { qty: 1 }],
  customer_name: "Asha Devi", customer_phone: "9800000010", address: "12 Boring Road",
});
const db = (o: Record<string, unknown> = {}) => fakeDb({
  orders: { data: [order("o1", "k1", "2026-12-11T13:00:00+05:30"), order("o2", "k2", "2026-12-11T20:00:00+05:30"), order("o0", "k1", "2026-12-10T13:00:00+05:30")] },
  kitchens: { data: [{ id: "k1", synthetic: false }, { id: "k2", synthetic: true }] },
  ...o,
});

test("no personal column is asked for", async () => {
  const d = db();
  await readNotebookOrders(FROM, TO, d.client);
  const cols = d.asked.filter((a) => a.startsWith("select ")).join(" ");
  for (const p of ["customer_name", "customer_phone", "address", "drop_lat", "drop_lng", "instructions", "pin_code", "money_due_note"]) assert.ok(!cols.includes(p), p);
});

test("only orders of the window come back, with ids, status, times, item count and bill", async () => {
  const out = await readNotebookOrders(FROM, TO, db().client);
  assert.equal(out?.length, 2);
  assert.deepEqual(out?.[0], { orderId: "o1", kitchenId: "k1", status: "delivered", placedAt: "2026-12-11T13:00:00+05:30", promisedAt: "2026-12-11T13:45:00+05:30", itemCount: 3, billPaise: 36000, synthetic: false });
});

test("a synthetic kitchen marks its orders", async () => {
  assert.equal((await readNotebookOrders(FROM, TO, db().client))?.find((o) => o.orderId === "o2")?.synthetic, true);
});

test("a failed read of the orders or of the kitchens is no answer", async () => {
  assert.equal(await readNotebookOrders(FROM, TO, db({ orders: { error: { message: "down" } } }).client), null);
  assert.equal(await readNotebookOrders(FROM, TO, db({ kitchens: { throws: true } }).client), null);
});

// Rule 14: the server sends good data AND an error at once. `bad` is the call (0 = first) that gets the error; -1 is none.
const bothAtOnce = (datas: unknown[], bad: number) => {
  let n = 0;
  const next = () => {
    const i = n++;
    const chain: object = new Proxy({}, { get: (_, k) => (k === "then" ? (ok: (r: unknown) => unknown) => Promise.resolve({ data: datas[i], error: i === bad ? { message: "x" } : null }).then(ok) : () => chain) });
    return chain;
  };
  return { from: next, rpc: next } as never;
};

test("data and an error at once is null, on each of the two reads", async () => {
  const datas = [[order("o1", "k1", "2026-12-11T13:00:00+05:30")], [{ id: "k1", synthetic: false }]];
  assert.equal((await readNotebookOrders(FROM, TO, bothAtOnce(datas, -1)))?.length, 1);
  for (const bad of [0, 1]) assert.equal(await readNotebookOrders(FROM, TO, bothAtOnce(datas, bad)), null, `read ${bad}`);
});
