import { test } from "node:test";
import assert from "node:assert/strict";
import { readKitchenRatings } from "./kitchenRatings";

// A fake rpc only: no test ever sends an ask to the server.
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const Q = { kitchenId: "k-1", from: "2026-12-01T00:00:00+05:30", to: "2026-12-08T00:00:00+05:30" };
const row = (order_id: string, extra: Record<string, unknown> = {}) => ({ order_id, delivered_at: "2026-12-01T13:05:00Z", food_score: 2, rider_score: null, food_tags: ["cold"], rider_tags: [], ...extra });

test("three rows are read and mapped", async () => {
  const f = fake([row("o-1"), row("o-2", { rider_tags: null }), row("o-3", { food_score: 5, food_tags: null })]);
  const out = await readKitchenRatings(Q, f.c);
  assert.equal(out?.length, 3);
  assert.deepEqual(out?.[0], { orderId: "o-1", deliveredAt: "2026-12-01T13:05:00Z", foodScore: 2, riderScore: null, foodTags: ["cold"], riderTags: [] });
  assert.deepEqual(out?.[2].foodTags, []);
  assert.deepEqual(f.seen, [["kitchen_week_ratings_v1", { p_kitchen: "k-1", p_from: Q.from, p_to: Q.to }]]);
});

test("no person in a row", async () => {
  const out = await readKitchenRatings(Q, fake([row("o-1", { session_id: "s-1", comment: "call me on 9800000010", phone: "x", address: "y", rider_lat: 1 })]).c);
  for (const r of out ?? []) assert.deepEqual(Object.keys(r), ["orderId", "deliveredAt", "foodScore", "riderScore", "foodTags", "riderTags"]);
  assert.equal(out?.length, 1);
});

test("no function yet is null", async () => {
  assert.equal(await readKitchenRatings(Q, fake(null, { code: "PGRST202", message: "Could not find the function" }).c), null);
  assert.equal(await readKitchenRatings(Q, { rpc: async () => { throw new TypeError("offline"); } } as never), null);
});
