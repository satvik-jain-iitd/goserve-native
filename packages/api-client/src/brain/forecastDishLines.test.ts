import { test } from "node:test";
import assert from "node:assert/strict";
import { readForecastDishLines, FORECAST_DISH_COLS } from "./forecastDishLines";
import { fakeDb, MISSING } from "./testFake";

const FROM = "2026-12-11T00:00:00+05:30", TO = "2026-12-12T00:00:00+05:30";
const person = { customer_name: "Asha Devi", customer_phone: "9800000010", address: "12 Boring Road", drop_lat: 25.6, drop_lng: 85.1, instructions: "ring" };
const orders = [
  { id: "o1", kitchen_id: "k1", created_at: "2026-12-11T13:05:00+05:30", items: [{ menu_item_id: "veg-thali", qty: 2, name: "Veg Thali", price_paise: 12000 }], ...person },
  { id: "o2", kitchen_id: "k1", created_at: "2026-12-11T13:40:00+05:30", items: [{ menu_item_id: "veg-thali", qty: 1 }, { menu_item_id: "paneer-roll", qty: 1 }], ...person },
  { id: "o0", kitchen_id: "k1", created_at: "2026-12-10T13:40:00+05:30", items: [{ menu_item_id: "veg-thali", qty: 9 }], ...person },
];

test("only the three columns are asked", async () => {
  const d = fakeDb({ orders: { data: orders } });
  await readForecastDishLines(FROM, TO, d.client);
  assert.equal(FORECAST_DISH_COLS, "kitchen_id, created_at, items");
  for (const a of ["orders", "select kitchen_id, created_at, items", `created_at>=${FROM}`, `created_at<${TO}`]) assert.ok(d.asked.includes(a), a);
});

test("one line per item", async () => {
  const out = await readForecastDishLines(FROM, TO, fakeDb({ orders: { data: orders } }).client);
  assert.equal(out?.length, 3);
  assert.deepEqual(out?.[0], { kitchenId: "k1", placedAt: "2026-12-11T13:05:00+05:30", dishId: "veg-thali", qty: 2 });
  assert.deepEqual(out?.map((l) => `${l.dishId}x${l.qty}`), ["veg-thalix2", "veg-thalix1", "paneer-rollx1"]);
});

test("no person reaches a line", async () => {
  const out = await readForecastDishLines(FROM, TO, fakeDb({ orders: { data: orders } }).client);
  for (const l of out ?? []) assert.deepEqual(Object.keys(l).sort(), ["dishId", "kitchenId", "placedAt", "qty"]);
});

test("a failed or missing read is null", async () => {
  assert.equal(await readForecastDishLines(FROM, TO, fakeDb({ orders: { error: MISSING } }).client), null);
  assert.equal(await readForecastDishLines(FROM, TO, fakeDb({ orders: { throws: true } }).client), null);
});

test("an order with no items gives no line", async () => {
  const d = fakeDb({ orders: { data: [{ kitchen_id: "k1", created_at: "2026-12-11T13:05:00+05:30", items: null }] } });
  assert.deepEqual(await readForecastDishLines(FROM, TO, d.client), []);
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

test("data and an error at once is null", async () => {
  assert.notEqual(await readForecastDishLines(FROM, TO, bothAtOnce([orders], -1)), null);
  assert.equal(await readForecastDishLines(FROM, TO, bothAtOnce([orders], 0)), null);
});
