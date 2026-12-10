import { test } from "node:test";
import assert from "node:assert/strict";
import { readMenuRatings } from "./menuRatings";

const q = { kitchenId: "k1", from: "2026-11-13T00:00:00+05:30", to: "2026-12-11T00:00:00+05:30" };
const fake = (reply: { data?: unknown; error?: unknown; throws?: boolean }) => {
  const asked: unknown[] = [];
  const client = { rpc: async (fn: string, args: unknown) => { asked.push([fn, args]); if (reply.throws) throw new Error("network"); return { data: reply.data ?? null, error: reply.error ?? null }; } } as never;
  return { client, asked };
};
const row = (order_id: string, food_score: number, extra: Record<string, unknown> = {}) =>
  ({ order_id, kitchen_id: "k1", rated_at: "2026-12-10T14:00:00+05:30", food_score, comment: "nice", dish_ids: ["veg-thali"], ...extra });

test("it calls the read function with the window", async () => {
  const f = fake({ data: [] });
  await readMenuRatings(q, f.client);
  assert.deepEqual(f.asked, [["menu_ratings_read_v1", { p_kitchen: "k1", p_from: q.from, p_to: q.to }]]);
});

test("three rows map to camelCase", async () => {
  const rows = await readMenuRatings(q, fake({ data: [row("o1", 5), row("o2", 4), row("o3", 2)] }).client);
  assert.equal(rows?.length, 3);
  assert.deepEqual(rows?.[0], { orderId: "o1", kitchenId: "k1", ratedAt: "2026-12-10T14:00:00+05:30", foodScore: 5, comment: "nice", dishIds: ["veg-thali"] });
  assert.deepEqual(rows?.map((r) => r.foodScore), [5, 4, 2]);
});

test("a missing function is null", async () => {
  assert.equal(await readMenuRatings(q, fake({ error: { code: "PGRST202", message: "Could not find the function" } }).client), null);
  assert.equal(await readMenuRatings(q, fake({ throws: true }).client), null);
  assert.equal(await readMenuRatings(q, fake({ data: { not: "a list" } }).client), null);
});

test("no comment is null and no person key", async () => {
  const rows = await readMenuRatings(q, fake({ data: [row("o1", 5, { comment: undefined, session_id: "s1", customer_phone: "x", dish_ids: null })] }).client);
  assert.equal(rows?.[0].comment, null);
  assert.deepEqual(rows?.[0].dishIds, []);
  assert.deepEqual(Object.keys(rows?.[0] ?? {}), ["orderId", "kitchenId", "ratedAt", "foodScore", "comment", "dishIds"]);
});

test("data and an error at once is null", async () => {
  assert.equal(await readMenuRatings(q, fake({ data: [row("o1", 5)], error: { message: "x" } }).client), null);
});
