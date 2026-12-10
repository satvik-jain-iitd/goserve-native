// F2-S11: read an old rider-choice row (table decision_log) as a diary line.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromDecisionLog, DECISION_LOG_RULE_VERSION, type DecisionLogRow } from "./decisionLog";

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
