// The pin map's zoom rule (CR-0069). Web b91fcdf: app/src/screens/PinMapScreen.tsx. Words: drawing v3-009-far.
import test from "node:test";
import assert from "node:assert/strict";
import { zoomRule } from "./pinMap";

const ASK = { strip: { kind: "warn", text: "Zoom in to set the pin on your building" }, hint: "Zoom in to set the pin" };

test("at the open zoom (17) and at the set level (16) Confirm works", () => {
  assert.equal(zoomRule(17), null);
  assert.equal(zoomRule(16), null);
});

test("past the set level the strip and the hint say why", () => {
  assert.deepEqual(zoomRule(15), ASK);
});

test("a city with no place yet opens at 12: Confirm sleeps from the start", () => {
  assert.deepEqual(zoomRule(12), ASK);
});

test("the phone's map counts in fractions: just past the level sleeps, just inside does not", () => {
  assert.deepEqual(zoomRule(15.9), ASK);
  assert.equal(zoomRule(16.1), null);
});
