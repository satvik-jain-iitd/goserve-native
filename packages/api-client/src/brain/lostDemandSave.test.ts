import { test } from "node:test";
import assert from "node:assert/strict";
import { saveLostDemand } from "./lostDemandSave";

// A fake rpc only (copied from liveAddresses.test.ts:6-9). No test sends a line to the server.
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const ASK = { kind: "sold_out", stage: "place", kitchenId: "k1", dishes: [{ id: "veg-thali", qty: 2 }], pin: "560102" } as const;

test("one call with the line's facts", async () => {
  const f = fake({ ok: true });
  assert.equal(await saveLostDemand({ ...ASK, dishes: [...ASK.dishes] }, f.c), true);
  assert.deepEqual(f.seen, [["lost_demand_add_v1", { p_kind: "sold_out", p_stage: "place", p_kitchen: "k1", p_dishes: [{ id: "veg-thali", qty: 2 }], p_pin: "560102" }]]);
});

test("a missing function is no answer", async () => {
  assert.equal(await saveLostDemand({ ...ASK, dishes: [] }, fake(null, { code: "PGRST202", message: "Could not find the function" }).c), null);
});

test("no internet is no answer", async () => {
  const offline = { rpc: async () => { throw new TypeError("offline"); } } as never;
  assert.equal(await saveLostDemand({ ...ASK, dishes: [] }, offline), null);
  assert.equal(await saveLostDemand({ ...ASK, dishes: [] }, fake({ ok: false, error: "bad_kind" }).c), null);
  assert.equal(await saveLostDemand({ ...ASK, dishes: [] }, fake({ ok: true }, { message: "x" }).c), null);
});

test("no user id and no time is sent", async () => {
  const f = fake({ ok: true });
  await saveLostDemand({ ...ASK, dishes: [] }, f.c);
  assert.deepEqual(Object.keys((f.seen[0] as [string, object])[1]).sort(), ["p_dishes", "p_kind", "p_kitchen", "p_pin", "p_stage"]);
});
