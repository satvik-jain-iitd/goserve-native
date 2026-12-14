import { test } from "node:test";
import assert from "node:assert/strict";
import { KITCHEN_ITEM_COLS, readKitchenItems } from "./kitchenItems";
import { fakeDb, MISSING } from "./testFake";

const row = (item: string, unit: string, pack_amount: number, lead_days = 1) => ({ kitchen_id: "k1", item, unit, pack_amount, lead_days });
const db = (o: Record<string, unknown> = {}) => fakeDb({ kitchen_items: { data: [row("Toor Dal", "kg", 5), row("oil", "l", 1, 2), { ...row("salt", "kg", 1), kitchen_id: "k2" }] }, ...o });

test("it asks kitchen_items for one kitchen", async () => {
  const d = db();
  await readKitchenItems("k1", d.client);
  assert.deepEqual(d.asked, ["kitchen_items", `select ${KITCHEN_ITEM_COLS}`, "kitchen_id=k1"]);
});

test("a row becomes a card in base units", async () => {
  assert.deepEqual(await readKitchenItems("k1", db().client), [
    { item: "toor dal", baseUnit: "g", packBase: 5000, leadDays: 1 },
    { item: "oil", baseUnit: "ml", packBase: 1000, leadDays: 2 },
  ]);
});

test("a missing table is no answer", async () => {
  assert.equal(await readKitchenItems("k1", db({ kitchen_items: { error: MISSING } }).client), null);
  assert.equal(await readKitchenItems("k1", db({ kitchen_items: { throws: true } }).client), null);
});

test("a bad unit is left out", async () => {
  assert.deepEqual((await readKitchenItems("k1", db({ kitchen_items: { data: [row("toor dal", "cups", 5), row("oil", "l", 1)] } }).client))?.map((c) => c.item), ["oil"]);
});

test("B1: the usual vendor's name comes with the card; none or blank adds nothing", async () => {
  const data = [{ ...row("paneer", "kg", 1), kitchen_vendors: { name: "Vendor U" } }, { ...row("oil", "l", 1), kitchen_vendors: null }, { ...row("ghee", "l", 1), kitchen_vendors: { name: " " } }];
  assert.deepEqual(await readKitchenItems("k1", db({ kitchen_items: { data } }).client), [
    { item: "paneer", baseUnit: "g", packBase: 1000, leadDays: 1, usualVendor: "Vendor U" },
    { item: "oil", baseUnit: "ml", packBase: 1000, leadDays: 1 },
    { item: "ghee", baseUnit: "ml", packBase: 1000, leadDays: 1 },
  ]);
  assert.ok(KITCHEN_ITEM_COLS.endsWith("kitchen_vendors(name)"));
});
