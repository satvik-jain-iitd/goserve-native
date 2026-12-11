// 9-S13: the "no kitchen here" place leaves one look line. Source reads only: the once key and the never-throw are
// proved by packages/api-client/src/brain/lostDemandNote.test.ts (A1-S14). No look changes here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const app = readFileSync(join(__dirname, "..", "App.tsx"), "utf8");

test("the unserved place notes one look", () => {
  assert.match(app, /noteLostDemand\(\{ code: "not_served", stage: "look", items: \[\], kitchenId: null, pin, once: `look:\$\{pin\}` \}\)/);
});

test("it sits in the unserved handler, only when live, not awaited", () => {
  assert.match(app, /onUnserved=\{\(words, at, pin\) => \{[^\n]*if \(apiClient\.live\) void liveBrain\.noteLostDemand/);
});

test("the Tell me ask is not changed", () => {
  assert.equal(app.split("liveAddresses.areaRequest(").length - 1, 1);
});
