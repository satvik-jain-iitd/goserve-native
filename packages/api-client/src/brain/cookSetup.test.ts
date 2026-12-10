// 5-S15: one call reads the cook cards, the pot limit and the recipes of one kitchen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { COOK_CARD_COLS, readCookSetup } from "./cookSetup";
import { fakeDb, MISSING } from "./testFake";

const card = (id: string, name: string, per: number, kitchen_id = "K1") => ({
  menu_item_id: id, kitchen_id, mode: "batch", portions_per_batch: per, smallest_batch: 5, cook_min: 40, hold_min: 120, menu_items: { name },
});
const cards = { data: [card("d-dal", "Dal Tadka", 20), card("d-rice", "Jeera Rice", 11), card("d-x", "Other", 9, "K2")] };
const limits = { data: [{ kitchen_id: "K1", batches_at_once: 4 }] };
const recipes = { data: [{ menu_item_id: "d-dal", kitchen_id: "K1", makes_portions: 20, item: "toor dal", amount: 2, unit: "kg" }] };

test("it asks dish_cook_cards with COOK_CARD_COLS for kitchen K1", async () => {
  const { client, asked } = fakeDb({ dish_cook_cards: cards, kitchen_cook_limits: limits, dish_recipe_lines: recipes });
  await readCookSetup("K1", client);
  const i = asked.indexOf("dish_cook_cards");
  assert.deepEqual(asked.slice(i, i + 3), ["dish_cook_cards", `select ${COOK_CARD_COLS}`, "kitchen_id=K1"]);
});

test("two card rows map to two cook cards, the name from menu_items", async () => {
  const { client } = fakeDb({ dish_cook_cards: cards, kitchen_cook_limits: limits, dish_recipe_lines: recipes });
  const s = await readCookSetup("K1", client);
  assert.deepEqual(s.cards, [
    { dishId: "d-dal", dishName: "Dal Tadka", mode: "batch", portionsPerBatch: 20, smallestBatch: 5, cookMin: 40, holdMin: 120 },
    { dishId: "d-rice", dishName: "Jeera Rice", mode: "batch", portionsPerBatch: 11, smallestBatch: 5, cookMin: 40, holdMin: 120 },
  ]);
  assert.deepEqual(s.recipes, [{ dishId: "d-dal", makesPortions: 20, item: "toor dal", amount: 2, unit: "kg" }]);
});

test("the card table missing gives cards null; limit and recipes still load", async () => {
  const { client } = fakeDb({ dish_cook_cards: { error: MISSING }, kitchen_cook_limits: limits, dish_recipe_lines: recipes });
  const s = await readCookSetup("K1", client);
  assert.equal(s.cards, null);
  assert.deepEqual(s.limit, { batchesAtOnce: 4 });
  assert.equal(s.recipes?.length, 1);
});

test("no limit row for the kitchen means not set", async () => {
  const { client } = fakeDb({ dish_cook_cards: cards, kitchen_cook_limits: { data: [{ kitchen_id: "K2", batches_at_once: 3 }] }, dish_recipe_lines: recipes });
  assert.deepEqual((await readCookSetup("K1", client)).limit, { batchesAtOnce: null });
});

test("the network fails: all three are null, never an empty list, and nothing throws", async () => {
  const { client } = fakeDb({ dish_cook_cards: { throws: true }, kitchen_cook_limits: { throws: true }, dish_recipe_lines: { throws: true } });
  assert.deepEqual(await readCookSetup("K1", client), { cards: null, limit: null, recipes: null });
});

test("a client whose from() throws: all three are null and the call resolves", async () => {
  const client = { from: () => { throw new Error("boom"); } } as never;
  assert.deepEqual(await readCookSetup("K1", client), { cards: null, limit: null, recipes: null });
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

test("data and an error at once is null for that part only", async () => {
  const datas = [cards.data.slice(0, 2), limits.data, recipes.data];
  const ok = await readCookSetup("K1", bothAtOnce(datas, -1));
  assert.ok(ok.cards && ok.limit && ok.recipes);
  for (const [bad, part] of (["cards", "limit", "recipes"] as const).entries()) {
    const s = await readCookSetup("K1", bothAtOnce(datas, bad));
    for (const p of ["cards", "limit", "recipes"] as const) assert.equal(s[p] === null, p === part, `${part}: ${p}`);
  }
});
