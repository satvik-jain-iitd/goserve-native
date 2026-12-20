import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HealthScreen } from "./HealthScreen";

test("HealthScreen: says Checking while checks are null", () => {
  const html = renderToStaticMarkup(React.createElement(HealthScreen, { checks: null }));
  assert.ok(html.includes("Checking…"));
});

test("HealthScreen: all OK says All green", () => {
  const html = renderToStaticMarkup(React.createElement(HealthScreen, { checks: [{ name: "Supabase", ok: true, ms: 120 }] }));
  assert.ok(html.includes("All green"));
  assert.ok(html.includes("check-Supabase"));
});

test("HealthScreen: one failure says Something failed", () => {
  const html = renderToStaticMarkup(
    React.createElement(HealthScreen, { checks: [{ name: "Supabase", ok: true, ms: 120 }, { name: "n8n", ok: false, ms: null, note: "timeout" }] })
  );
  assert.ok(html.includes("Something failed"));
  assert.ok(html.includes("timeout"));
});

// ---- H1: a live build reads the server (web app/src/lib/health.ts:13-23); "Sample" stays only in a build with no server ----
import fs from "node:fs";
import path from "node:path";
import { checkSupabase } from "../lib/health";
import { settingsInner } from "./AdminScreen";

const clock = (...t: number[]) => () => t.shift() ?? 0;

test("H1: a live check reads one menu row with the public key and shows the real time, never Sample", async () => {
  const asked: unknown[] = [];
  const c = await checkSupabase(async (u, i) => (asked.push([u, i?.headers?.apikey]), { ok: true, status: 200 }), "https://x.supabase.co", "pub", clock(1000, 1087));
  assert.deepEqual(asked, [["https://x.supabase.co/rest/v1/menu_items?select=id&limit=1", "pub"]]);
  assert.deepEqual(c, { name: "Supabase", ok: true, ms: 87 });
  const html = renderToStaticMarkup(React.createElement(HealthScreen, { checks: [c] }));
  assert.ok(html.includes("87 ms") && html.includes("All green"));
  assert.ok(!html.includes("Sample"));
});

test("H1: a failed ping shows a FAIL row with the plain reason", async () => {
  const bad = await checkSupabase(async () => ({ ok: false, status: 500 }), "u", "k", clock(0, 40));
  assert.deepEqual(bad, { name: "Supabase", ok: false, ms: 40, note: "Unexpected answer (500)." });
  const none = await checkSupabase(async () => { throw new Error("offline"); }, "u", "k");
  assert.deepEqual(none, { name: "Supabase", ok: false, ms: null, note: "No answer." });
  const html = renderToStaticMarkup(React.createElement(HealthScreen, { checks: [none] }));
  assert.ok(html.includes("FAIL") && html.includes("No answer.") && html.includes("Something failed"));
});

test("H1: a build with no server keeps the sample rows; a live build draws LiveHealth", () => {
  const html = renderToStaticMarkup(<>{settingsInner("health")}</>);
  assert.ok(html.includes("Sample (offline)"), "non-live is unchanged");
  const src = fs.readFileSync(path.join(__dirname, "AdminScreen.tsx"), "utf8");
  assert.match(src, /case "health": return apiClient\.live \? <LiveHealth \/> : <HealthScreen checks=\{SAMPLE_CHECKS\} \/>;/);
});

test("N-11 (CR-0024): Health sits in the shared scroll cue", () => {
  const h = renderToStaticMarkup(React.createElement(HealthScreen, { checks: null }));
  assert.match(h, /data-testid="health-cue"/);
  assert.doesNotMatch(h, /See below/);
});
