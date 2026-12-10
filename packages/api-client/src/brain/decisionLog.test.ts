// F2-S11: read an old rider-choice row (table decision_log) as a diary line. F2-S12: read those rows from the server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromDecisionLog, readDecisionLog, DECISION_LOG_RULE_VERSION, type DecisionLogRow } from "./decisionLog";

const riders = [{ id: "r1", free: true, distance_m: 400, trips_done: 2 }, { id: "r2", free: true, distance_m: 900, trips_done: 1 }];
const row = (d: Record<string, unknown> = {}, o: Partial<DecisionLogRow> = {}): DecisionLogRow => ({
  id: 812, kitchen_id: "k-1", order_id: "o-101", created_at: "2026-12-11T07:10:00.000Z",
  decision: { state: { riders }, options: ["r1", "r2", "none"], chosen_pick: "r2", chosen_by: "rule", chosen_chance: 1, params_version: 1, jev: null, result: null, ...d },
  ...o,
});

test("an old row becomes a rider choice line", () => {
  assert.deepEqual(fromDecisionLog(row()), {
    id: "decision_log:812", kind: "rider_choice", at: "2026-12-11T07:10:00.000Z", orderId: "o-101", kitchenId: "k-1",
    seen: { riders, options: ["r1", "r2", "none"] }, ruleVersion: "rider_rules_v2@unknown", chose: { riderId: "r2", by: "rule", chance: 1 },
  });
});

test("the old version 1 is not trusted", () => {
  assert.equal(fromDecisionLog(row({ params_version: 1 }))?.ruleVersion, "rider_rules_v2@unknown");
  assert.equal(fromDecisionLog(row({ params_version: 4 }))?.ruleVersion, DECISION_LOG_RULE_VERSION);
});

test("a model answer becomes the shadow", () => {
  const jev = { pick: "r1", confidence: 0.81, ms: 640, model: "typesafe/jev-1.13" };
  assert.deepEqual(fromDecisionLog(row({ jev }))?.shadow, { adviser: "jev", version: "typesafe/jev-1.13", chose: { riderId: "r1", confidence: 0.81 }, ms: 640 });
  assert.deepEqual(fromDecisionLog(row({ jev: { pick: "r1", confidence: 0.5 } }))?.shadow, { adviser: "jev", version: "unknown", chose: { riderId: "r1", confidence: 0.5 }, ms: 0 });
  assert.equal("shadow" in (fromDecisionLog(row()) ?? {}), false);
});

test("an empty result gives no outcome", () => {
  assert.equal("outcome" in (fromDecisionLog(row()) ?? {}), false);
});

test("a bad row is no line", () => {
  for (const decision of ["x", null, [1, 2]]) assert.equal(fromDecisionLog(row({}, { decision })), null);
  const line = fromDecisionLog(row({}, { order_id: null }));
  assert.equal("orderId" in (line ?? {}), false);
});

// F2-S12: read diary lines from the server. A small fake whose chain ends at limit(n).
function fakeLog(answer: { data: unknown; error: unknown } | "throw") {
  const asked: string[] = [];
  const q = {
    select: (c: string) => (asked.push(c), q),
    eq: (k: string, v: unknown) => (asked.push(`${k}=${v}`), q),
    gte: (k: string, v: unknown) => (asked.push(`${k}>=${v}`), q),
    order: (k: string, o?: { ascending?: boolean }) => (asked.push(`order ${k} ${o?.ascending === false ? "desc" : "asc"}`), q),
    limit: (n: number) => (asked.push(`limit ${n}`), answer === "throw" ? Promise.reject(new Error("network")) : Promise.resolve(answer)),
  };
  return { client: { from: (t: string) => (asked.push(t), q) } as never, asked };
}
const r = (id: number, d: Record<string, unknown> = {}) => row(d, { id });

test("three old rows come back as lines, newest first", async () => {
  const lines = await readDecisionLog({ limit: 50 }, fakeLog({ data: [r(3), r(2), r(1)], error: null }).client);
  assert.deepEqual(lines?.map((l) => [l.id, l.kind]), [["decision_log:3", "rider_choice"], ["decision_log:2", "rider_choice"], ["decision_log:1", "rider_choice"]]);
});

test("the request asks for one kitchen, a start time and 50 rows", async () => {
  const db = fakeLog({ data: [], error: null });
  await readDecisionLog({ kitchenId: "k-1", since: "2026-12-11T00:00:00.000Z" }, db.client);
  assert.deepEqual(db.asked, ["decision_log", "id, kitchen_id, order_id, created_at, decision", "kitchen_id=k-1", "created_at>=2026-12-11T00:00:00.000Z", "order created_at desc", "limit 50"]);
});

test("a refused read is no answer", async () => {
  assert.equal(await readDecisionLog({}, fakeLog({ data: null, error: { code: "42501", message: "permission denied" } }).client), null);
  assert.equal(await readDecisionLog({}, fakeLog("throw").client), null);
});

test("a bad row is skipped", async () => {
  const bad = { ...r(2), decision: "x" };
  assert.equal((await readDecisionLog({}, fakeLog({ data: [r(3), bad, r(1)], error: null }).client))?.length, 2);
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

test("data and an error at once is null", async () => {
  assert.equal((await readDecisionLog({}, bothAtOnce([[row()]], -1)))?.length, 1);
  assert.equal(await readDecisionLog({}, bothAtOnce([[row()]], 0)), null);
});
