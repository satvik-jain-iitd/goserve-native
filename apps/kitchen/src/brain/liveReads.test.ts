// The live reads behind the kitchen's AI parts (wiring brief W2 to W6): each read's answer maps to the part's prop,
// a failed read (null or a throw) leaves the prop undefined, and a build that is not live calls no read.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import type { CookPlanChose, Purchase, StockCount, WasteDay, WasteLine } from "@goserve/brain";
import { buyListPartRows, cookPlanPartRows, countLastLines, countSheetFacts, saveCountLines } from "./liveReads";

const NOW = "2026-12-12T21:00:00+05:30";
let calls = 0;
const never = async () => { calls++; return null; };   // counts: a build that is not live must call no read

// ---- W2 (10-S18): tomorrow's buy list from the item cards and the stock book ----
const cards = [
  { item: "toor dal", baseUnit: "g" as const, packBase: 20000, leadDays: 1 },
  { item: "ghee", baseUnit: "ml" as const, packBase: 1000, leadDays: 1 },
];
const buy = (day: string): Purchase => ({ kitchenId: "k1", vendor: "Vendor B", item: "toor dal", amount: 10, unit: "kg", paidPaise: 120000, boughtAt: `${day}T09:00:00+05:30` });
const book = {
  counts: [{ kitchenId: "k1", item: "toor dal", amount: 5, unit: "kg", countedAt: "2026-12-12T20:00:00+05:30" }] as StockCount[],
  buys: ["2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"].map(buy),
  problems: [],
};

test("W2: the item cards and the stock book map to the buy list rows", async () => {
  const asked: string[] = [];
  const rows = await buyListPartRows(true, "k1", NOW, {
    items: async (k) => (asked.push(`items ${k}`), cards),
    book: async (k, since) => (asked.push(`book ${k} ${since}`), book),
  });
  // 10 kg a day, 2 days and 20% more, less the 5 kg counted: 19 kg, so one 20 kg pack; ghee was never counted
  assert.deepEqual(rows, [
    { item: "Toor dal", amount: "20 kg", vendor: "Vendor B" },
    { item: "Ghee", countIt: true, vendor: null },
  ]);
  assert.deepEqual(asked, ["items k1", "book k1 2026-11-12"]);
});

test("W2: a failed read leaves the buy list undefined", async () => {
  assert.equal(await buyListPartRows(true, "k1", NOW, { items: async () => null, book: async () => book }), undefined);
  assert.equal(await buyListPartRows(true, "k1", NOW, { items: async () => cards, book: async () => null }), undefined);
  assert.equal(await buyListPartRows(true, "k1", NOW, { items: async () => { throw new Error("network"); }, book: async () => book }), undefined);
});

test("W2: not live, no read is called", async () => {
  calls = 0;
  assert.equal(await buyListPartRows(false, "k1", NOW, { items: never, book: never }), undefined);
  assert.equal(calls, 0);
});

// ---- W3 (5-S27): today's cook plan ----
const plan: CookPlanChose = {
  basis: "forecast", limitKnown: true, toOrder: [], noCard: [], clashes: [],
  lines: [{ dishId: "d1", dishName: "Dal Tadka", portions: 60, batches: [20, 20, 20], small: false, startBy: "2026-12-12T11:10:00+05:30", readyBy: "2026-12-12T11:40:00+05:30", forecast: 60 }],
};

test("W3: the kept plan maps to the cook plan rows; no plan is the one empty row", async () => {
  const asked: string[] = [];
  const rows = await cookPlanPartRows(true, "k1", NOW, async (k, now) => (asked.push(`${k} ${now}`), { plan, wrote: 0, reason: "saved" }));
  assert.deepEqual(rows, [{ kind: "dish", title: "Dal Tadka", line: "Cook 60 · 3 batches · start by 11:10" }]);
  assert.deepEqual(asked, [`k1 ${NOW}`]);
  assert.deepEqual(await cookPlanPartRows(true, "k1", NOW, async () => ({ plan: null, wrote: 0, reason: "no_forecast" })),
    [{ kind: "empty", title: "No plan today. Cook as you do." }]);
});

test("W3: a failed read leaves the cook plan undefined", async () => {
  assert.equal(await cookPlanPartRows(true, "k1", NOW, async () => ({ plan: null, wrote: 0, reason: "no_answer" })), undefined);
  assert.equal(await cookPlanPartRows(true, "k1", NOW, async () => { throw new Error("network"); }), undefined);
});

test("W3: not live, no read is called", async () => {
  calls = 0;
  assert.equal(await cookPlanPartRows(false, "k1", NOW, never as never), undefined);
  assert.equal(calls, 0);
});

// ---- W4 (6-S23, 6-S24): the count of the day ----
const count = (dishId: string, left = 0): WasteLine =>
  ({ kitchenId: "k1", day: "2026-12-12", slot: "day", dishId, dishName: dishId, cooked: 40, left, went: left ? "thrown" : null, savedAt: "2026-12-12T16:40:00Z" });

test("W4: today's count lines map to countLast; the read asks for today only", async () => {
  const asked: string[] = [];
  const lines = [count("dal", 6)];
  assert.deepEqual(await countLastLines(true, "k1", NOW, async (k, from, to) => (asked.push(`${k} ${from} ${to}`), lines)), lines);
  assert.deepEqual(asked, ["k1 2026-12-12 2026-12-12"]);
  assert.deepEqual(await countLastLines(true, "k1", NOW, async () => []), []);   // the table is there, nothing counted yet
});

test("W4: a failed read leaves countLast undefined (no row)", async () => {
  assert.equal(await countLastLines(true, "k1", NOW, async () => null), undefined);
  assert.equal(await countLastLines(true, "k1", NOW, async () => { throw new Error("network"); }), undefined);
});

test("W4: not live, no read is called", async () => {
  calls = 0;
  assert.equal(await countLastLines(false, "k1", NOW, never as never), undefined);
  assert.equal(calls, 0);
});

test("W4: the sheet gets the menu's dishes, today's sold and the carried counts; a failed day read gives empty ones", async () => {
  const day = { rows: [{ dishId: "dal", sold: 30, carriedIn: 4 }, { dishId: "rice", sold: 0, carriedIn: 0 }] } as unknown as WasteDay;
  const menu = async () => [{ id: "dal", name: "Dal Tadka" }, { id: "rice", name: "Jeera Rice" }];
  assert.deepEqual(await countSheetFacts("k1", NOW, { menu, day: async () => day }), {
    day: "2026-12-12", dishes: [{ id: "dal", name: "Dal Tadka" }, { id: "rice", name: "Jeera Rice" }], sold: { dal: 30, rice: 0 }, carried: { dal: 4, rice: 0 },
  });
  assert.deepEqual(await countSheetFacts("k1", NOW, { menu: async () => { throw new Error("network"); }, day: async () => null }), { day: "2026-12-12", dishes: [], sold: {}, carried: {} });
});

test("W4: a save sends every line with its carried count; any failed line says the sheet's own 'Could not save'", async () => {
  const sent: string[] = [];
  assert.equal(await saveCountLines([count("dal", 6), count("rice")], { dal: 4 }, async (l, c) => (sent.push(`${l.dishId} ${c}`), true)), 2);
  assert.deepEqual(sent, ["dal 4", "rice 0"]);
  assert.equal(await saveCountLines([count("dal", 6)], {}, async () => null), null);
  assert.equal(await saveCountLines([count("dal", 6)], {}, async () => ({ error: "Left cannot be more than cooked." })), null);
  assert.equal(await saveCountLines([count("dal", 6)], {}, async () => { throw new Error("network"); }), null);
});
