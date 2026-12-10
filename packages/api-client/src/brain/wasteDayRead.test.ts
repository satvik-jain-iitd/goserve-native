import { test } from "node:test";
import assert from "node:assert/strict";
import { readWasteDay } from "./wasteDayRead";
import { MISSING } from "./testFake";

type Answer = { data?: unknown; error?: unknown; throws?: boolean };
/** One `from(table)` that answers per table name and records every call. Rows are as the server would give them. */
function fake(t: Record<string, Answer>) {
  const asked: string[] = [];
  const from = (name: string) => {
    asked.push(name);
    const a = t[name] ?? { data: [] };
    const answer = () => (a.throws ? Promise.reject(new Error("network")) : Promise.resolve({ data: a.data ?? null, error: a.error ?? null }));
    const q: Record<string, unknown> = {
      maybeSingle: () => (asked.push("maybeSingle"), answer()),
      then: (ok: (r: unknown) => unknown, bad?: (e: unknown) => unknown) => answer().then(ok, bad),
    };
    for (const k of ["select", "eq", "in", "gte", "lte", "lt", "order", "range"])
      q[k] = (x: unknown, y: unknown) => (asked.push(`${k} ${x}${y === undefined || typeof y === "object" ? "" : ` ${y}`}`), q);
    return q;
  };
  return { client: { from } as never, asked };
}
const count = { kitchen_id: "k1", day: "2026-12-03", slot: "day", dish_id: "d-dal", dish_name: "Dal Tadka", cooked: 40, left_over: 6, went: "thrown", saved_at: "2026-12-03T22:10:00+05:30" };
const order = (created_at: string) => ({
  id: "o1", kitchen_id: "k1", status: "delivered", created_at, delivered_at: null, cancelled_by: null, cancel_reason: null,
  items: [{ menu_item_id: "d-dal", name: "Dal Tadka", qty: 31, price_paise: 9000 }],
});
const cost = { dish_id: "d-dal", cost_paise: 3800, from_day: "2026-12-01", saved_at: "2026-12-01T10:00:00+05:30" };
const tables = (o: Record<string, Answer> = {}) => ({
  kitchens: { data: null }, dish_day_counts: { data: [count] }, orders: { data: [order("2026-12-03T13:00:00+05:30")] },
  order_events: { data: [] }, dish_costs: { data: [cost] }, ...o,
});

test("one call gives the day", async () => {
  const d = await readWasteDay("k1", "2026-12-03", fake(tables()).client);
  assert.equal(d?.ruleVersion, "waste_ledger@1");
  assert.deepEqual([d?.rows[0].dishName, d?.rows[0].sold, d?.rows[0].money.leftPaise], ["Dal Tadka", 31, 22800]);
});

test("no count table is no answer", async () => {
  assert.equal(await readWasteDay("k1", "2026-12-03", fake(tables({ dish_day_counts: { error: MISSING } })).client), null);
});

test("a failed order read is no answer", async () => {
  assert.equal(await readWasteDay("k1", "2026-12-03", fake(tables({ orders: { error: { message: "x" } } })).client), null);
  assert.equal(await readWasteDay("k1", "2026-12-03", fake(tables({ orders: { throws: true } })).client), null);
});

test("no cost table still gives the day", async () => {
  const d = await readWasteDay("k1", "2026-12-03", fake(tables({ dish_costs: { error: MISSING } })).client);
  assert.ok(d && d.rows.length > 0);
  assert.ok(d.rows.every((r) => r.money.note === "cost not set"));
});

test("the kitchen's hours are used", async () => {
  const late = { orders: { data: [order("2026-12-04T00:15:00+05:30")] } };
  const f = fake(tables({ ...late, kitchens: { data: { opens_at: "18:00:00", closes_at: "02:00:00" } } }));
  const d = await readWasteDay("k1", "2026-12-03", f.client);
  assert.equal(d?.rows[0].sold, 31);
  for (const a of ["kitchens", "select opens_at, closes_at", "eq id k1", "maybeSingle"]) assert.ok(f.asked.includes(a), a);
  const noHours = await readWasteDay("k1", "2026-12-03", fake(tables({ ...late, kitchens: { error: { message: "x" } } })).client);
  assert.equal(noHours?.rows[0].sold, 0);
});

test("orders are read for the day and the next; counts from the carry day", async () => {
  const f = fake(tables());
  await readWasteDay("k1", "2026-12-03", f.client);
  for (const a of ["gte created_at 2026-12-03T00:00:00+05:30", "lt created_at 2026-12-05T00:00:00+05:30", "gte day 2026-12-02", "lte day 2026-12-03"]) assert.ok(f.asked.includes(a), a);
});
