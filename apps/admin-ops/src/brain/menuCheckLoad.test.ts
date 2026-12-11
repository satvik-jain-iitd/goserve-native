import { test } from "node:test";
import assert from "node:assert/strict";
import type { ChangeLine, DishCost, MenuRatingRow, MenuSaleLine } from "@goserve/brain";
import { loadMenuCheck, type MenuCheckReaders } from "./menuCheckLoad";

const NOW = "2026-12-11T07:30:00.000Z";
const daysAgo = (n: number) => new Date(Date.parse(NOW) - n * 86_400_000).toISOString();
const q = { now: NOW, kitchenId: "k1", opensAt: "08:00", closesAt: "22:00", menu: [{ dishId: "veg-thali", name: "Veg Thali", pricePaise: 12000 }] };
const sale: MenuSaleLine = { kitchenId: "k1", placedAt: daysAgo(1), dishId: "veg-thali", plates: 30, pricePaise: 12000 };
const cost: DishCost = { dishId: "veg-thali", costPaise: 7800, fromDay: "2026-01-01", savedAt: "2026-01-01T00:00:00.000Z" };
const rating: MenuRatingRow = { orderId: "o1", kitchenId: "k1", ratedAt: daysAgo(1), foodScore: 5, comment: null, dishIds: ["veg-thali"] };
const r = (o: Partial<MenuCheckReaders> = {}): MenuCheckReaders => ({
  sales: async () => [sale], costs: async () => [cost], ratings: async () => [rating], changes: async () => [], ...o,
});

test("a null sales read or a null cost read gives null", async () => {
  assert.equal(await loadMenuCheck(q, r({ sales: async () => null })), null);
  assert.equal(await loadMenuCheck(q, r({ costs: async () => null })), null);
});

test("a null ratings read still gives rows, each with a null score", async () => {
  const got = await loadMenuCheck(q, r({ ratings: async () => null }));
  assert.equal(got?.rows.length, 1);
  assert.equal(got?.rows[0].score, null);
});

test("30 plates at 12000 with a cost of 7800 is a star with its name, and no price change gives a null verdict", async () => {
  const row = (await loadMenuCheck(q, r()))?.rows[0];
  assert.deepEqual({ dishId: row?.dishId, name: row?.name, kind: row?.kind, verdict: row?.verdict }, { dishId: "veg-thali", name: "Veg Thali", kind: "star", verdict: null });
});

test("a price change 3 days before now is too soon to judge (minSideDays 7)", async () => {
  const change: ChangeLine = { thing: "dish", id: "veg-thali", field: "price_paise", old: 11000, new: 12000, at: daysAgo(3), role: "admin" };
  const changes: MenuCheckReaders["changes"] = async (a) => (a.thing === "dish" && a.thingId === "veg-thali" ? [change] : []);
  assert.equal((await loadMenuCheck(q, r({ changes })))?.rows[0].verdict, "too_soon");
});

test("a failed change read gives a null verdict, never a guess", async () => {
  assert.equal((await loadMenuCheck(q, r({ changes: async () => null })))?.rows[0].verdict, null);
});
