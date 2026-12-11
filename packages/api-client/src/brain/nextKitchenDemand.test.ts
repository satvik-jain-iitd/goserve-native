import { test } from "node:test";
import assert from "node:assert/strict";
import { readNextKitchenDemand } from "./nextKitchenDemand";

// A fake rpc only (copied from liveAddresses.test.ts:6-9).
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};

test("one call, rows mapped", async () => {
  const f = fake([{ pin: "800020", day: "2026-11-12", looked_not_asked: 9, askers: 5 }, { pin: "800026", day: "2026-11-20", looked_not_asked: 7, askers: 2 }]);
  assert.deepEqual(await readNextKitchenDemand("2026-11-01", "2026-11-30", f.c), [
    { pin: "800020", day: "2026-11-12", lookedNotAsked: 9, askers: 5 },
    { pin: "800026", day: "2026-11-20", lookedNotAsked: 7, askers: 2 },
  ]);
  assert.deepEqual(f.seen, [["next_kitchen_demand_v1", { p_from: "2026-11-01", p_to: "2026-11-30" }]]);
});

test("a missing function is no answer", async () => {
  assert.equal(await readNextKitchenDemand("2026-11-01", "2026-11-30", fake(null, { code: "PGRST202" }).c), null);
  const throws = { rpc: async () => { throw new Error("network"); } } as never;
  assert.equal(await readNextKitchenDemand("2026-11-01", "2026-11-30", throws), null);
});

test("not an admin is no answer", async () => {
  assert.equal(await readNextKitchenDemand("2026-11-01", "2026-11-30", fake(null, { message: "not_allowed" }).c), null);
});

test("data and an error at once is null", async () => {
  assert.equal(await readNextKitchenDemand("2026-11-01", "2026-11-30", fake([{ pin: "800020", day: "2026-11-12", looked_not_asked: 1, askers: 1 }], { message: "x" }).c), null);
});

test("a bad row is left out", async () => {
  const good = { pin: "800020", day: "2026-11-12", looked_not_asked: 9, askers: 5 };
  const f = fake([{ pin: "80002", day: "2026-11-12", looked_not_asked: 1, askers: 1 }, { pin: "800026", day: "2026-11-20", looked_not_asked: 7, askers: -1 }, good]);
  assert.deepEqual(await readNextKitchenDemand("2026-11-01", "2026-11-30", f.c), [{ pin: "800020", day: "2026-11-12", lookedNotAsked: 9, askers: 5 }]);
});
