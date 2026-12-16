import { test } from "node:test";
import assert from "node:assert/strict";
import { readZoneState } from "./zoneState";

const ROW = { kitchen_id: "k1", state: "slow", waiting: 7, riders: 3, updated_at: "2026-12-11T07:18:00Z" };
function fake(answer: { data?: unknown; error?: unknown; throws?: boolean }) {
  const asked: unknown[] = [];
  const client = {
    rpc: async (fn: string, args: unknown) => {
      asked.push(fn, args);
      if (answer.throws) throw new Error("network");
      return { data: answer.data ?? null, error: answer.error ?? null };
    },
  };
  return { client: client as never, asked };
}

test("7-S31: asks zone_rush_v1 for one kitchen and maps the row", async () => {
  const f = fake({ data: [ROW] });
  assert.deepEqual(await readZoneState("k1", f.client), { kitchenId: "k1", state: "slow", waiting: 7, riders: 3, updatedAt: "2026-12-11T07:18:00Z" });
  assert.deepEqual(f.asked, ["zone_rush_v1", { p_kitchen: "k1" }]);
});

test("no row is null", async () => {
  assert.equal(await readZoneState("k1", fake({ data: [] }).client), null);
  assert.equal(await readZoneState("k1", fake({ data: null }).client), null);
});

test("an error or a throw is null", async () => {
  assert.equal(await readZoneState("k1", fake({ error: { message: "down" } }).client), null);
  assert.equal(await readZoneState("k1", fake({ throws: true }).client), null);
});

test("data and an error together is null", async () => {
  assert.equal(await readZoneState("k1", fake({ data: [ROW], error: { message: "x" } }).client), null);
});

test("an unknown state is null", async () => {
  assert.equal(await readZoneState("k1", fake({ data: [{ ...ROW, state: "busy" }] }).client), null);
});
