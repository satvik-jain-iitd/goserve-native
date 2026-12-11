import { test } from "node:test";
import assert from "node:assert/strict";
import { readLostDemandOrders } from "./lostDemandOrders";

// A fake rpc only (as in lostDemandSave.test.ts).
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const ROWS = [
  { who: "a1b2c3d4e5f6", kitchen_id: "k1", at: "2026-12-14T07:44:00+00:00", dish_ids: ["dal-rice"] },
  { who: "0f0f0f0f0f0f", kitchen_id: "k1", at: "2026-12-14T08:02:00+00:00", dish_ids: ["veg-thali", "lassi"] },
];

test("two orders come back in the small shape", async () => {
  const f = fake(ROWS);
  assert.deepEqual(await readLostDemandOrders("2026-12-14", f.c), [
    { who: "a1b2c3d4e5f6", kitchenId: "k1", at: "2026-12-14T07:44:00+00:00", dishIds: ["dal-rice"] },
    { who: "0f0f0f0f0f0f", kitchenId: "k1", at: "2026-12-14T08:02:00+00:00", dishIds: ["veg-thali", "lassi"] },
  ]);
  assert.deepEqual(f.seen, [["lost_demand_orders_day_v1", { p_day: "2026-12-14" }]]);
});

test("a missing function is null", async () => {
  assert.equal(await readLostDemandOrders("2026-12-14", fake(null, { code: "PGRST202" }).c), null);
  assert.equal(await readLostDemandOrders("2026-12-14", fake(ROWS, { message: "x" }).c), null);
});

test("a throw is null", async () => {
  assert.equal(await readLostDemandOrders("2026-12-14", { rpc: async () => { throw new Error("network"); } } as never), null);
});

test("a row with no who is left out", async () => {
  const out = await readLostDemandOrders("2026-12-14", fake([{ ...ROWS[0], who: null }, ROWS[1]]).c);
  assert.deepEqual(out?.map((o) => o.who), ["0f0f0f0f0f0f"]);
});
