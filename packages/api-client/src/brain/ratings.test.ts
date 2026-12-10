// A5-S12: read and save the Food and Rider stars, as web lib/rating.ts does, but never throw.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readMyRating, saveMyRating } from "./ratings";

// A fake rpc only: no test ever sends an ask to the server.
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } };
};
const thrown = { rpc: async () => { throw new TypeError("offline"); } };

test("the saved stars are read", async () => {
  const a = fake({ food: 4, rider: null, has_rider: true });
  assert.deepEqual(await readMyRating("o-1", a.c as never), { food: 4, rider: null, hasRider: true });
  assert.deepEqual(a.seen, [["my_order_rating_v1", { p_order: "o-1" }]]);
  assert.deepEqual(await readMyRating("o-1", fake(null).c as never), { food: null, rider: null, hasRider: true });   // no rating yet: web's start
});

test("a tap is saved", async () => {
  const a = fake({ ok: true });
  assert.equal(await saveMyRating("o-1", "food", 2, a.c as never), true);
  assert.deepEqual(a.seen, [["rate_my_order_v1", { p_order: "o-1", p_field: "food", p_score: 2 }]]);
});

test("a refusal is false", async () => {
  assert.equal(await saveMyRating("o-1", "food", 2, fake({ ok: false, error: "not_delivered" }).c as never), false);
  assert.equal(await saveMyRating("o-1", "food", 2, fake(null, { message: "JWT expired" }).c as never), false);
});

test("an error is null, never thrown", async () => {
  assert.equal(await readMyRating("o-1", fake(null, { code: "PGRST202", message: "Could not find the function" }).c as never), null);
  assert.equal(await readMyRating("o-1", thrown as never), null);
  assert.equal(await saveMyRating("o-1", "rider", 5, thrown as never), false);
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

test("data and an error at once: the read is null and the save is false", async () => {
  const stars = { food: 4, rider: null, has_rider: true };
  assert.notEqual(await readMyRating("o-1", bothAtOnce([stars], -1)), null);
  assert.equal(await readMyRating("o-1", bothAtOnce([stars], 0)), null);
  assert.equal(await saveMyRating("o-1", "food", 2, bothAtOnce([{ ok: true }], -1)), true);
  assert.equal(await saveMyRating("o-1", "food", 2, bothAtOnce([{ ok: true }], 0)), false);
});
