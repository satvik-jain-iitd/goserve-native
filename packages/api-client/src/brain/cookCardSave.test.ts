// 5-S16: save a dish's cook card.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { CookCard } from "@goserve/brain";
import { COOK_CARD_NOT_SET_UP, saveCookCard } from "./cookCardSave";
import { MISSING } from "./testFake";

const dal: CookCard = { dishId: "d-dal", dishName: "Dal Tadka", mode: "batch", portionsPerBatch: 20, smallestBatch: 10, cookMin: 40, holdMin: 120 };

function fake(error: unknown = null, throws = false) {
  const calls: unknown[][] = [];
  const client = { from: (t: string) => ({ upsert: async (row: unknown, o: unknown) => { calls.push([t, row, o]); if (throws) throw new Error("network"); return { error }; } }) } as never;
  return { client, calls };
}

test("the Dal Tadka card sends one upsert and the answer is null", async () => {
  const { client, calls } = fake();
  assert.equal(await saveCookCard("K1", dal, client), null);
  assert.deepEqual(calls, [["dish_cook_cards",
    { menu_item_id: "d-dal", kitchen_id: "K1", mode: "batch", portions_per_batch: 20, smallest_batch: 10, cook_min: 40, hold_min: 120 },
    { onConflict: "menu_item_id" }]]);
});

test("a card with 0 portions a batch sends nothing and gives the problem", async () => {
  const { client, calls } = fake();
  assert.equal(await saveCookCard("K1", { ...dal, portionsPerBatch: 0 }, client), "portionsPerBatch must be 1 or more");
  assert.equal(calls.length, 0);
});

test("two problems are joined into one line", async () => {
  const { client } = fake();
  assert.equal(await saveCookCard("K1", { ...dal, cookMin: null, holdMin: null }, client), "cookMin is missing. holdMin is missing");
});

test("the table missing gives the not set up line", async () => {
  assert.equal(await saveCookCard("K1", dal, fake(MISSING).client), COOK_CARD_NOT_SET_UP);
});

test("any other error, or a throw, gives the try again line", async () => {
  assert.equal(await saveCookCard("K1", dal, fake({ code: "42501", message: "denied" }).client), "Could not save. Try again.");
  assert.equal(await saveCookCard("K1", dal, fake(null, true).client), "Could not save. Try again.");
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

test("data and an error at once is not a save", async () => {
  assert.equal(await saveCookCard("K1", dal, bothAtOnce([[{ menu_item_id: "d-dal" }]], -1)), null);
  assert.equal(await saveCookCard("K1", dal, bothAtOnce([[{ menu_item_id: "d-dal" }]], 0)), "Could not save. Try again.");
});
