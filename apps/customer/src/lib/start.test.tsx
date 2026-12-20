import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { START_MIN_MS, START_OUT_MS, startStaysFor, useStart } from "./start";

// Web 4142eb3b lib/start.ts (CR-0005): the name stays at least 0.5 s, then fades out in 0.25 s.
test("start: the name stays at least 0.5 s after it first showed, and no longer once that is past", () => {
  assert.deepEqual([START_MIN_MS, START_OUT_MS], [500, 250]);
  assert.equal(startStaysFor(1000, 1000), 500);
  assert.equal(startStaysFor(1300, 1000), 200);
  assert.equal(startStaysFor(1600, 1000), 0, "checks that took longer: it leaves at once");
});

const Probe: React.FC<{ busy: boolean; still?: boolean }> = ({ busy, still = false }) => {
  const s = useStart(busy, 0, still);
  return React.createElement("i", null, s.show ? "shown" : "gone");
};
test("start: every open starts with the name; picture builds (still) never show it", () => {
  assert.ok(renderToStaticMarkup(React.createElement(Probe, { busy: true })).includes("shown"));
  assert.ok(renderToStaticMarkup(React.createElement(Probe, { busy: false })).includes("shown"), "even a quick start shows it 0.5 s");
  assert.ok(renderToStaticMarkup(React.createElement(Probe, { busy: true, still: true })).includes("gone"));
});
