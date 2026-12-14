import { test } from "node:test";
import assert from "node:assert/strict";
import { DISH_FORECAST_COLS, FORECAST_ORDER_CAP, FORECAST_ORDER_COLS, readDishForecast, readForecastOrders } from "./forecastOrders";
import { fakeDb } from "./testFake";

const SINCE = "2026-11-15T00:00:00+05:30";
const row = (id: string, x: Record<string, unknown> = {}) => ({ id, kitchen_id: "k1", created_at: "2026-12-05T07:30:00Z", ...x });

test("one kitchen's orders since a time map to the brain's order rows", async () => {
  const rows = await readForecastOrders("k1", SINCE, fakeDb({ orders: { data: [row("o1"), row("x", { kitchen_id: "k2" }), row("old", { created_at: "2026-11-01T07:30:00Z" })] } }).client);
  assert.deepEqual(rows, [{ orderId: "o1", kitchenId: "k1", placedAt: "2026-12-05T07:30:00Z", synthetic: false }]);
});

test("only the three plain columns and the two filters are asked", async () => {
  const db = fakeDb({ orders: { data: [row("o1")] } });
  await readForecastOrders("k1", SINCE, db.client);
  assert.equal(FORECAST_ORDER_COLS, "id, kitchen_id, created_at");
  assert.deepEqual(db.asked, ["orders", `select ${FORECAST_ORDER_COLS}`, "kitchen_id=k1", `created_at>=${SINCE}`]);
});

test("an error or a throw is no answer", async () => {
  assert.equal(await readForecastOrders("k1", SINCE, fakeDb({ orders: { error: { message: "down" } } }).client), null);
  assert.equal(await readForecastOrders("k1", SINCE, fakeDb({ orders: { throws: true } }).client), null);
  assert.equal(await readForecastOrders("k1", SINCE, { from: () => { throw new Error("boom"); } } as never), null);
});

test("data and an error together is no answer (rule 14)", async () => {
  const q = { select: () => q, eq: () => q, gte: () => q, then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: [row("o1")], error: { message: "x" } }).then(ok) };
  assert.equal(await readForecastOrders("k1", SINCE, { from: () => q } as never), null);
});

test("a full page may be cut, so it is no answer; one row under the cap is read", async () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => row(`o${i}`));
  assert.equal(await readForecastOrders("k1", SINCE, fakeDb({ orders: { data: many(FORECAST_ORDER_CAP) } }).client), null);
  assert.equal((await readForecastOrders("k1", SINCE, fakeDb({ orders: { data: many(FORECAST_ORDER_CAP - 1) } }).client))?.length, FORECAST_ORDER_CAP - 1);
});

// W3b: Monday 14 Dec, 13:00 IST hour (07:30Z). The four past Mondays: 16, 23, 30 Nov and 7 Dec.
test("dish forecast: plates per dish per hour through the W1 median rule", async () => {
  const at = (day: string, h = "07:30") => `${day}T${h}:00Z`;
  const data = [
    row("a", { created_at: at("2026-11-16"), items: [{ menu_item_id: "d1", qty: 1 }, { menu_item_id: "d2", qty: 5 }] }),
    row("b", { created_at: at("2026-11-23"), items: [{ menu_item_id: "d1", qty: 2 }, { name: "no id", qty: 9 }] }),
    row("c", { created_at: at("2026-11-30"), items: [{ menu_item_id: "d1", qty: 3 }] }),
    row("d", { created_at: at("2026-12-07"), items: [{ menu_item_id: "d1", qty: 4 }] }),
    row("e", { created_at: at("2026-12-07", "14:30"), items: [{ menu_item_id: "d1", qty: 7 }] }),   // 20:00 IST open one week only: no guess
    row("x", { kitchen_id: "k2", created_at: at("2026-12-07"), items: [{ menu_item_id: "d1", qty: 50 }] }),
  ];
  const db = fakeDb({ orders: { data } });
  const got = await readDishForecast("k1", "2026-12-14", db.client);
  assert.deepEqual(db.asked.slice(0, 3), ["orders", `select ${DISH_FORECAST_COLS}`, "kitchen_id=k1"]);
  assert.ok(db.asked[3].startsWith("created_at>=2026-11-15T18:30:00"), db.asked[3]);   // 16 Nov 00:00 IST
  assert.deepEqual(got, [
    { kitchenId: "k1", slot: "2026-12-14T13", of: "dish:d1", mid: 2.5, lo: 1, hi: 4, days: 4 },
    { kitchenId: "k1", slot: "2026-12-14T13", of: "dish:d2", mid: 0, lo: 0, hi: 5, days: 4 },
  ]);
  assert.equal(DISH_FORECAST_COLS, "id, kitchen_id, created_at, items");
});

test("dish forecast: no rows, an error, a throw or a full page is no answer", async () => {
  const many = Array.from({ length: FORECAST_ORDER_CAP }, (_, i) => row(`o${i}`, { items: [{ menu_item_id: "d1", qty: 1 }] }));
  assert.equal(await readDishForecast("k1", "2026-12-14", fakeDb({ orders: { data: [] } }).client), null);
  assert.equal(await readDishForecast("k1", "2026-12-14", fakeDb({ orders: { error: { message: "down" } } }).client), null);
  assert.equal(await readDishForecast("k1", "2026-12-14", fakeDb({ orders: { throws: true } }).client), null);
  assert.equal(await readDishForecast("k1", "2026-12-14", fakeDb({ orders: { data: many } }).client), null);
});
