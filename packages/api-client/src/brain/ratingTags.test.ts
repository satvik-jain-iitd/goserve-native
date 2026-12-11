import { test } from "node:test";
import assert from "node:assert/strict";
import { readMyRatingTags, saveMyRatingTags } from "./ratingTags";

// A fake rpc only: no test ever sends an ask to the server.
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const thrown = { rpc: async () => { throw new TypeError("offline"); } } as never;

test("the tags are saved", async () => {
  const f = fake({ ok: true });
  assert.equal(await saveMyRatingTags("o-1", "food", ["cold"], f.c), true);
  assert.deepEqual(f.seen, [["rate_my_order_tags_v1", { p_order: "o-1", p_field: "food", p_tags: ["cold"] }]]);
});

test("stars and tags are read", async () => {
  const f = fake({ food: 2, rider: null, has_rider: false, food_tags: ["cold"], rider_tags: [] });
  assert.deepEqual(await readMyRatingTags("o-1", f.c), { food: 2, rider: null, hasRider: false, foodTags: ["cold"], riderTags: [] });
  assert.deepEqual(f.seen, [["my_order_rating_v2", { p_order: "o-1" }]]);
});

test("no function yet is null", async () => {
  const none = () => fake(null, { code: "PGRST202", message: "Could not find the function" }).c;
  assert.equal(await readMyRatingTags("o-1", none()), null);
  assert.equal(await saveMyRatingTags("o-1", "food", ["cold"], none()), null);
  assert.equal(await readMyRatingTags("o-1", thrown), null);
  assert.equal(await saveMyRatingTags("o-1", "food", ["cold"], thrown), null);
});

test("a refusal is named", async () => {
  assert.deepEqual(await saveMyRatingTags("o-1", "food", ["cold"], fake({ ok: false, error: "score_too_high" }).c), { refused: "score_too_high" });
});
