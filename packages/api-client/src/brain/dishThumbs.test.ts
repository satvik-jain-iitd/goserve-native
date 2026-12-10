import { test } from "node:test";
import assert from "node:assert/strict";
import { saveDishThumbs } from "./dishThumbs";

const fake = (reply: { data?: unknown; error?: unknown; throws?: boolean }) => {
  const asked: unknown[] = [];
  const client = { rpc: async (fn: string, args: unknown) => { asked.push([fn, args]); if (reply.throws) throw new Error("network"); return { data: reply.data ?? null, error: reply.error ?? null }; } } as never;
  return { client, asked };
};

test("one pick, one call", async () => {
  const f = fake({ data: { ok: true } });
  assert.equal(await saveDishThumbs("o-1", [{ dishId: "raita", liked: false }], f.client), true);
  assert.deepEqual(f.asked, [["rate_my_dish_v1", { p_order: "o-1", p_dish: "raita", p_liked: false, p_tag: null }]]);
});

test("picks go one call each, in order, with the tag", async () => {
  const f = fake({ data: { ok: true } });
  await saveDishThumbs("o-1", [{ dishId: "a", liked: true }, { dishId: "b", liked: false, tag: "too_salty" }], f.client);
  assert.deepEqual(f.asked, [
    ["rate_my_dish_v1", { p_order: "o-1", p_dish: "a", p_liked: true, p_tag: null }],
    ["rate_my_dish_v1", { p_order: "o-1", p_dish: "b", p_liked: false, p_tag: "too_salty" }],
  ]);
});

test("no pick, no call", async () => {
  const f = fake({ data: { ok: true } });
  assert.equal(await saveDishThumbs("o-1", [], f.client), true);
  assert.equal(f.asked.length, 0);
});

test("a missing function is null", async () => {
  assert.equal(await saveDishThumbs("o-1", [{ dishId: "raita", liked: false }], fake({ error: { code: "PGRST202" } }).client), null);
  assert.equal(await saveDishThumbs("o-1", [{ dishId: "raita", liked: false }], fake({ data: { ok: false } }).client), null);
  assert.equal(await saveDishThumbs("o-1", [{ dishId: "raita", liked: false }], fake({ throws: true }).client), null);
});

test("the first failure stops the rest", async () => {
  const f = fake({ error: { code: "PGRST202" } });
  await saveDishThumbs("o-1", [{ dishId: "a", liked: true }, { dishId: "b", liked: true }], f.client);
  assert.equal(f.asked.length, 1);
});

test("data and an error at once is null", async () => {
  assert.equal(await saveDishThumbs("o-1", [{ dishId: "raita", liked: false }], fake({ data: { ok: true }, error: { message: "x" } }).client), null);
});
