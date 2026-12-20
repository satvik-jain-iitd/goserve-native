import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OpsNoNumbers, OpsScreen, suggestionText, median, formatMs, type Decision } from "./OpsScreen";

const base = { lags: [], stats: { runsToday: 0, lastDecideMs: null }, error: null, failed: {} };

test("OpsScreen: empty state says no ready orders", () => {
  const html = renderToStaticMarkup(React.createElement(OpsScreen, { ...base, orders: [], decisions: [] }));
  assert.ok(html.includes("No ready orders yet."));
  assert.ok(html.includes("No live order seen yet."));
});

test("OpsScreen: a ready order shows its suggestion line", () => {
  const d: Decision = { rule_pick: "r1", chosen_pick: "r1", jev_status: "ok", jev: { pick: "r1", confidence: 0.9, agrees: true } };
  const html = renderToStaticMarkup(
    React.createElement(OpsScreen, { ...base, orders: [{ id: "abcdef123456", status: "ready" }], decisions: [{ order_id: "abcdef123456", created_at: "", decision: d }] })
  );
  assert.ok(html.includes("abcdef12"));
  assert.ok(html.includes("AI suggests rider R1 (90%). The rule agrees."));
});

test("OpsScreen: helpers", () => {
  assert.equal(suggestionText({ rule_pick: "none", chosen_pick: "none", jev_status: "ok", jev: null }), "No rider is free.");
  assert.equal(median([3, 1, 2, 10]), 2.5);
  assert.equal(median([]), null);
  assert.equal(formatMs(1500), "1.5 s");
});

// ---- H2: web's numbers are n8n decide runs (app/src/lib/useOps.ts:24-41); a live build shows one plain line, never Sample ----
import fs from "node:fs";
import path from "node:path";
import { settingsInner } from "./AdminScreen";

test("H2: the live Ops view says No numbers yet and never Sample", () => {
  const html = renderToStaticMarkup(<OpsNoNumbers />);
  assert.ok(html.includes("No numbers yet."));
  assert.ok(!html.includes("Sample") && !html.includes("800 ms") && !html.includes("No ready orders yet"));
});

test("H2: a build with no server keeps the sample numbers; a live build draws OpsNoNumbers", () => {
  assert.ok(renderToStaticMarkup(<>{settingsInner("ops")}</>).includes("Sample numbers (offline demo)."), "non-live is unchanged");
  const src = fs.readFileSync(path.join(__dirname, "AdminScreen.tsx"), "utf8");
  assert.match(src, /case "ops": return apiClient\.live \? <OpsNoNumbers \/> : <OpsScreen /);
});

test("N-11 (CR-0024): Ops, with numbers or without, sits in the shared scroll cue", () => {
  for (const h of [renderToStaticMarkup(React.createElement(OpsScreen, { ...base, orders: [], decisions: [] })), renderToStaticMarkup(React.createElement(OpsNoNumbers))]) {
    assert.match(h, /data-testid="ops-cue"/);
    assert.doesNotMatch(h, /See below/);
  }
});
