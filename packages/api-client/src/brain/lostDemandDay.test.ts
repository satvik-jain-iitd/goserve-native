import { test } from "node:test";
import assert from "node:assert/strict";
import { readLostDemandDay } from "./lostDemandDay";

// A fake rpc only (as in lostDemandSave.test.ts).
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const ROW = { id: 1, kind: "sold_out", stage: "place", kitchen_id: "k1", dishes: [{ id: "veg-thali", qty: 1 }], pin: "560102", at: "2026-12-14T07:40:00+00:00", who: "a1b2c3d4e5f6" };
const ROW2 = { id: 2, kind: "kitchen_closed", stage: "look", kitchen_id: "k1", dishes: [], pin: null, at: "2026-12-14T08:10:00+00:00", who: "0f0f0f0f0f0f" };

test("two rows come back as two lines", async () => {
  const f = fake([ROW, ROW2]);
  assert.deepEqual(await readLostDemandDay("2026-12-14", "k1", f.c), [
    { id: "1", kind: "sold_out", stage: "place", kitchenId: "k1", dishes: [{ id: "veg-thali", qty: 1 }], pin: "560102", at: "2026-12-14T07:40:00+00:00", who: "a1b2c3d4e5f6" },
    { id: "2", kind: "kitchen_closed", stage: "look", kitchenId: "k1", dishes: [], pin: null, at: "2026-12-14T08:10:00+00:00", who: "0f0f0f0f0f0f" },
  ]);
  assert.deepEqual(f.seen, [["lost_demand_day_v1", { p_day: "2026-12-14", p_kitchen: "k1" }]]);
});

test("a missing function is null", async () => {
  assert.equal(await readLostDemandDay("2026-12-14", "k1", fake(null, { code: "PGRST202" }).c), null);
});

test("an unknown kind is left out", async () => {
  const out = await readLostDemandDay("2026-12-14", null, fake([{ ...ROW, kind: "lunch" }, { ...ROW2, kind: "paused" }]).c);
  assert.deepEqual(out?.map((l) => l.kind), ["paused"]);
});

test("not an admin is null", async () => {
  assert.equal(await readLostDemandDay("2026-12-14", "k1", fake(null, { message: "not_allowed" }).c), null);
  assert.equal(await readLostDemandDay("2026-12-14", "k1", { rpc: async () => { throw new Error("network"); } } as never), null);
  assert.deepEqual(await readLostDemandDay("2026-12-14", "k1", fake([]).c), []);
  assert.equal(await readLostDemandDay("2026-12-14", "k1", fake([ROW], { message: "x" }).c), null);
});
