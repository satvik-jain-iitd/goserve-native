// A1-S15, A1-S24: the customer screens note lost demand. Source reads only: the save itself is proved by
// packages/api-client/src/brain/lostDemandNote.test.ts (A1-S14). No look changes here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const home = readFileSync(join(__dirname, "..", "screens", "HomeScreen.tsx"), "utf8");

test("the closed menu notes one look", () => {
  assert.match(home, /stage: "look"/);
  assert.match(home, /once: `look:\$\{/);
});

test("the Tell me tap notes one ask and keeps its words", () => {
  assert.match(home, /stage: "ask"/);
  assert.ok(home.includes("We will tell you when it opens."));
});

test("an open kitchen notes nothing", () => {
  assert.match(home, /if \(closed && watchId\)[^\n]*noteLostDemand/);
});
