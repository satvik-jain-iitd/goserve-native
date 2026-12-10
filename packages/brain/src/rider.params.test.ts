import { test } from "node:test";
import assert from "node:assert/strict";
import { PARAMS_VERSION } from "./params";
import { RIDER_RULE_PARAMS, NEAREST_FRESH_PARAMS } from "./rider.params";

test("rule numbers", () => {
  const { version, mode, bandM, freshPingS, maxRiders } = RIDER_RULE_PARAMS;
  assert.deepEqual({ version, mode, bandM, freshPingS, maxRiders }, { version: "rider_fewest_trips@1", mode: "fewest_trips", bandM: 500, freshPingS: 90, maxRiders: 10 });
});

test("guess numbers are the web eta_rules version 2", () => {
  assert.equal(RIDER_RULE_PARAMS.speedMPerMin, 333.33);
  assert.equal(RIDER_RULE_PARAMS.detour, 1.3);
});

test("a verdict needs 200 real choices", () => {
  assert.equal(RIDER_RULE_PARAMS.realChoiceFloor, 200);
});

test("nearest_fresh@1, 90 s, both frozen, both versions in the agreed form", () => {
  assert.deepEqual({ ...NEAREST_FRESH_PARAMS }, { version: "nearest_fresh@1", freshPingS: 90 });
  for (const p of [RIDER_RULE_PARAMS, NEAREST_FRESH_PARAMS]) {
    assert.ok(Object.isFrozen(p));
    assert.match(p.version, PARAMS_VERSION);
  }
});
