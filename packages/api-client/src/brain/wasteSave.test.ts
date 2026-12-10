import { test } from "node:test";
import assert from "node:assert/strict";
import type { WasteLine } from "@goserve/brain";
import { saveWasteCount } from "./wasteSave";
import { MISSING } from "./testFake";

/** Records every call; insert answers like the server (no row back), or with an error, or throws. */
function fake(a: { error?: unknown; throws?: boolean } = {}) {
  const asked: unknown[] = [];
  const answer = () => (a.throws ? Promise.reject(new Error("network")) : Promise.resolve({ data: null, error: a.error ?? null }));
  const q = {
    insert: (row: unknown) => (asked.push("insert", row), answer()),
    update: (row: unknown) => (asked.push("update", row), answer()),
    upsert: (row: unknown) => (asked.push("upsert", row), answer()),
    delete: () => (asked.push("delete"), answer()),
  };
  return { client: { from: (t: string) => (asked.push(t), q) } as never, asked };
}
const line = (o: Partial<WasteLine> = {}): WasteLine => ({
  kitchenId: "k1", day: "2026-12-03", slot: "day", dishId: "d-dal", dishName: "Dal Tadka", cooked: 40, left: 6, went: "thrown", ...o,
});
const sent = { kitchen_id: "k1", day: "2026-12-03", slot: "day", dish_id: "d-dal", dish_name: "Dal Tadka", cooked: 40, left_over: 6, went: "thrown" };

test("a good line is one insert", async () => {
  const f = fake();
  assert.equal(await saveWasteCount(line({ savedAt: "2026-12-03T22:10:00+05:30" }), 0, f.client), true);
  assert.deepEqual(f.asked, ["dish_day_counts", "insert", sent]);
});

test("a bad line is never sent", async () => {
  const f = fake();
  assert.deepEqual(await saveWasteCount(line({ left: 46 }), 0, f.client), { error: "Left cannot be more than cooked." });
  assert.deepEqual(f.asked, []);
});

test("two saves are two rows", async () => {
  const f = fake();
  await saveWasteCount(line(), 0, f.client);
  await saveWasteCount(line({ cooked: 50 }), 0, f.client);
  assert.equal(f.asked.filter((x) => x === "insert").length, 2);
  assert.equal(f.asked.some((x) => x === "update" || x === "upsert" || x === "delete"), false);
});

test("a missing table is no answer", async () => {
  assert.equal(await saveWasteCount(line(), 0, fake({ error: MISSING }).client), null);
  assert.equal(await saveWasteCount(line(), 0, fake({ throws: true }).client), null);
});
