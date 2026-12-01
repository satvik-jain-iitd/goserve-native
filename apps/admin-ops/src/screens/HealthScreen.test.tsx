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
