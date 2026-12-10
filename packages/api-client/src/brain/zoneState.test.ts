import { test } from "node:test";
import assert from "node:assert/strict";
import { readZoneState } from "./zoneState";

const ROW = { kitchen_id: "k1", state: "slow", waiting: 7, riders: 3, updated_at: "2026-12-11T07:18:00Z" };
function fake(answer: { data?: unknown; error?: unknown; throws?: boolean }) {
  const asked: string[] = [];
  const q = {
    select: (cols: string) => (asked.push(cols), q),
    eq: (k: string, v: unknown) => (asked.push(`${k}=${v}`), q),
    maybeSingle: async () => {
      if (answer.throws) throw new Error("network");
      return { data: answer.data ?? null, error: answer.error ?? null };
    },
  };
  return { client: { from: (t: string) => (asked.push(t), q) } as never, asked };
}

test("asks zone_state for one kitchen and maps the row", async () => {
  const f = fake({ data: ROW });
  assert.deepEqual(await readZoneState("k1", f.client), { kitchenId: "k1", state: "slow", waiting: 7, riders: 3, updatedAt: "2026-12-11T07:18:00Z" });
  assert.deepEqual(f.asked, ["zone_state", "kitchen_id, state, waiting, riders, updated_at", "kitchen_id=k1"]);
});

test("no row is null", async () => {
  assert.equal(await readZoneState("k1", fake({ data: null }).client), null);
});

test("an error or a throw is null", async () => {
  assert.equal(await readZoneState("k1", fake({ error: { message: "down" } }).client), null);
  assert.equal(await readZoneState("k1", fake({ throws: true }).client), null);
});

test("data and an error together is null", async () => {
  assert.equal(await readZoneState("k1", fake({ data: ROW, error: { message: "x" } }).client), null);
});

test("an unknown state is null", async () => {
  assert.equal(await readZoneState("k1", fake({ data: { ...ROW, state: "busy" } }).client), null);
});
