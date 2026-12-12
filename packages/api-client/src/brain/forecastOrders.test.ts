import { test } from "node:test";
import assert from "node:assert/strict";
import { FORECAST_ORDER_CAP, FORECAST_ORDER_COLS, readForecastOrders } from "./forecastOrders";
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
