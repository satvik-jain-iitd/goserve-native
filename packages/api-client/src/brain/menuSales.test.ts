import { test } from "node:test";
import assert from "node:assert/strict";
import { readMenuSales } from "./menuSales";
import { fakeDb, MISSING } from "./testFake";

const from = "2026-12-11T00:00:00+05:30", to = "2026-12-12T00:00:00+05:30";
const order = (id: string, items: unknown[], extra: Record<string, unknown> = {}) =>
  ({ id, kitchen_id: "k1", created_at: "2026-12-11T13:00:00+05:30", status: "delivered", items, ...extra });
const two = [
  order("o1", [{ menu_item_id: "veg-thali", name: "Veg Thali", qty: 2, price_paise: 12000 }]),
  order("o2", [{ menu_item_id: "paneer-roll", qty: 1, price_paise: 9000 }]),
];

test("it asks orders for five columns only", async () => {
  const f = fakeDb({ orders: { data: two } });
  await readMenuSales({ from, to }, f.client);
  assert.deepEqual(f.asked, ["orders", "select id, kitchen_id, created_at, status, items", "status=delivered", `created_at>=${from}`, `created_at<${to}`]);
});

test("a kitchen asked for is one more filter", async () => {
  const f = fakeDb({ orders: { data: [...two, order("o3", [{ menu_item_id: "x", qty: 1, price_paise: 1 }], { kitchen_id: "k2" })] } });
  const lines = await readMenuSales({ from, to, kitchenId: "k1" }, f.client);
  assert.ok(f.asked.includes("kitchen_id=k1"));
  assert.equal(lines?.length, 2);
});

test("one line per order item", async () => {
  assert.deepEqual(await readMenuSales({ from, to }, fakeDb({ orders: { data: two } }).client), [
    { kitchenId: "k1", placedAt: "2026-12-11T13:00:00+05:30", dishId: "veg-thali", plates: 2, pricePaise: 12000 },
    { kitchenId: "k1", placedAt: "2026-12-11T13:00:00+05:30", dishId: "paneer-roll", plates: 1, pricePaise: 9000 },
  ]);
});

test("no person in the answer", async () => {
  const person = { customer_name: "A", customer_phone: "9", address: "street", drop_lat: 12.9, drop_lng: 77.6, note: "ring" };
  const lines = await readMenuSales({ from, to }, fakeDb({ orders: { data: two.map((o) => ({ ...o, ...person })) } }).client);
  for (const l of lines ?? []) assert.deepEqual(Object.keys(l), ["kitchenId", "placedAt", "dishId", "plates", "pricePaise"]);
  assert.equal(lines?.length, 2);
});

test("a cancelled order is left out", async () => {
  // A server that forgets the status filter: the code must still drop the cancelled order.
  const rows = [...two, order("o9", [{ menu_item_id: "raita", qty: 1, price_paise: 3000 }], { status: "cancelled" })];
  const chain: Record<string, unknown> = { then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(ok) };
  for (const k of ["select", "eq", "gte", "lt"]) chain[k] = () => chain;
  const loose = { from: () => chain } as never;
  const lines = await readMenuSales({ from, to }, loose);
  assert.deepEqual(lines?.map((l) => l.dishId), ["veg-thali", "paneer-roll"]);
});

test("a failed read is null", async () => {
  assert.equal(await readMenuSales({ from, to }, fakeDb({ orders: { error: MISSING } }).client), null);
  assert.equal(await readMenuSales({ from, to }, fakeDb({ orders: { throws: true } }).client), null);
});

test("data and an error at once is null", async () => {
  const chain: Record<string, unknown> = { then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: two, error: { message: "x" } }).then(ok) };
  for (const k of ["select", "eq", "gte", "lt"]) chain[k] = () => chain;
  assert.equal(await readMenuSales({ from, to }, { from: () => chain } as never), null);
});
