import { test } from "node:test";
import assert from "node:assert/strict";
import { saveDishCost } from "./dishCostSave";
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
const cost = { dishId: "d-dal", costPaise: 4200, fromDay: "2026-12-05" };

test("a cost is one insert", async () => {
  const f = fake();
  assert.equal(await saveDishCost(cost, f.client), true);
  assert.deepEqual(f.asked, ["dish_costs", "insert", { dish_id: "d-dal", cost_paise: 4200, from_day: "2026-12-05" }]);
});

test("0 or below is never sent", async () => {
  for (const costPaise of [0, -500, 12.5]) {
    const f = fake();
    assert.deepEqual(await saveDishCost({ ...cost, costPaise }, f.client), { error: "The cost must be more than 0." });
    assert.deepEqual(f.asked, []);
  }
});

test("a missing table is no answer", async () => {
  assert.equal(await saveDishCost(cost, fake({ error: MISSING }).client), null);
  assert.equal(await saveDishCost(cost, fake({ throws: true }).client), null);
});

// Rule 14: the server sends good data AND an error at once. `bad` is the call (0 = first) that gets the error; -1 is none.
const bothAtOnce = (datas: unknown[], bad: number) => {
  let n = 0;
  const next = () => {
    const i = n++;
    const chain: object = new Proxy({}, { get: (_, k) => (k === "then" ? (ok: (r: unknown) => unknown) => Promise.resolve({ data: datas[i], error: i === bad ? { message: "x" } : null }).then(ok) : () => chain) });
    return chain;
  };
  return { from: next, rpc: next } as never;
};

test("data and an error at once is not a save", async () => {
  assert.equal(await saveDishCost(cost, bothAtOnce([[{ dish_id: "d-dal" }]], -1)), true);
  assert.equal(await saveDishCost(cost, bothAtOnce([[{ dish_id: "d-dal" }]], 0)), null);
});
