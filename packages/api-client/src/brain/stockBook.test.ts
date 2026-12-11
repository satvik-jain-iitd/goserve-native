import { test } from "node:test";
import assert from "node:assert/strict";
import { PURCHASE_COLS, STOCK_COUNT_COLS, readStockBook } from "./stockBook";
import { fakeDb, MISSING } from "./testFake";

const AT = "2026-12-02T09:00:00+05:30";
const count = (item: string, unit = "kg") => ({ kitchen_id: "k1", item, amount: 4, unit, counted_at: AT });
const buy = (item: string) => ({ kitchen_id: "k1", item, amount: 5, unit: "kg", paid_paise: 60000, bought_at: AT, kitchen_vendors: { name: "Ram Traders" } });
const db = (o: Record<string, unknown> = {}) => fakeDb({
  kitchen_stock_counts: { data: [count("toor dal"), count("rice"), { ...count("salt"), kitchen_id: "k2" }] },
  kitchen_purchases: { data: [buy("toor dal"), buy("rice"), buy("oil"), { ...buy("old"), bought_at: "2026-11-30T09:00:00+05:30" }] },
  ...o,
});

test("it asks both tables for one kitchen since a day", async () => {
  const d = db();
  await readStockBook("k1", "2026-12-01", d.client);
  assert.deepEqual(d.asked, [
    "kitchen_stock_counts", `select ${STOCK_COUNT_COLS}`, "kitchen_id=k1", "counted_at>=2026-12-01T00:00:00+05:30",
    "kitchen_purchases", `select ${PURCHASE_COLS}`, "kitchen_id=k1", "bought_at>=2026-12-01T00:00:00+05:30",
  ]);
});

test("rows become checked lines", async () => {
  const out = await readStockBook("k1", "2026-12-01", db().client);
  assert.equal(out?.counts.length, 2);
  assert.equal(out?.buys.length, 3);
  assert.deepEqual(out?.counts[0], { kitchenId: "k1", item: "toor dal", amount: 4, unit: "kg", countedAt: AT });
  assert.deepEqual(out?.buys[0], { kitchenId: "k1", vendor: "Ram Traders", item: "toor dal", amount: 5, unit: "kg", paidPaise: 60000, boughtAt: AT });
  assert.deepEqual(out?.problems, []);
});

test("a missing table is no answer", async () => {
  assert.equal(await readStockBook("k1", "2026-12-01", db({ kitchen_stock_counts: { error: MISSING } }).client), null);
  assert.equal(await readStockBook("k1", "2026-12-01", db({ kitchen_purchases: { error: MISSING } }).client), null);
  assert.equal(await readStockBook("k1", "2026-12-01", db({ kitchen_purchases: { throws: true } }).client), null);
});

test("a bad row is left out and named", async () => {
  const out = await readStockBook("k1", "2026-12-01", db({ kitchen_stock_counts: { data: [count("toor dal", "cups"), count("rice")] } }).client);
  assert.deepEqual(out?.counts.map((c) => c.item), ["rice"]);
  assert.deepEqual(out?.problems, ["count toor dal: unit must be kg, g, l, ml or pc"]);
});
