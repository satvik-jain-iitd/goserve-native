import { test } from "node:test";
import assert from "node:assert/strict";
import { readLaterSlotCounts } from "./laterSlotCounts";

// A fake rpc only: no test ever sends an ask to the server.
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};

test("counts are keyed like the slots", async () => {
  const f = fake([{ slot_from: "2026-12-11T08:30:00+00:00", booked: 3 }]);
  assert.deepEqual(await readLaterSlotCounts("k1", f.c), { "2026-12-11T14:00:00+05:30": 3 });
  assert.deepEqual(f.seen, [["later_slot_counts_v1", { p_kitchen: "k1" }]]);
});

test("no function yet is null", async () => {
  assert.equal(await readLaterSlotCounts("k1", fake(null, { code: "PGRST202", message: "Could not find the function" }).c), null);
});

test("a throw is null", async () => {
  assert.equal(await readLaterSlotCounts("k1", { rpc: async () => { throw new TypeError("offline"); } } as never), null);
  assert.deepEqual(await readLaterSlotCounts("k1", fake([]).c), {});
});
