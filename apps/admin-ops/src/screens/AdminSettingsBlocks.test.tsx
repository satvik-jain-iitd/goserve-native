import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { settingsInner } from "./AdminScreen";
import { resetSettings, saveSettings } from "../lib/settings";
import type { SettingsView } from "./AdminSettings";

const html = (v: SettingsView) => renderToStaticMarkup(React.createElement(React.Fragment, null, settingsInner(v)));

test("Settings blocks: every row opens a real screen with web's words", () => {
  resetSettings();
  const want: Record<string, string[]> = {
    pay: ["Payment methods", "Cash at the door", "UPI at the door", "UPI QR", "Not set up yet", "UPI online", "Card online"],
    offers: ["Early friend offer", "Give the early friend offer", "Amount off the first order", "Rupees · 10 to 500", "Set amount"],
    fees: ["Delivery fee", "Rupees on every order · 0 to 200", "Sold-out swap discount", "% off the new item, paid by us · 0 to 50"],
    rider: ["Rider app", "Past days on Today", "0 means today only", "Incentive"],
    login: ["Phone code login", "Needs an SMS provider. Off until one is live."],
    handover: ["Kitchen handoff code", "Customer handoff code"],
    support: ["Support phone", "Customers call this number. 10 digits."],
  };
  for (const [v, words] of Object.entries(want)) {
    const h = html(v as SettingsView);
    assert.ok(!h.includes("Not in the native app yet"), v);
    for (const w of words) assert.ok(h.includes(w), `${v}: ${w}`);
  }
});

test("Rider app: the amount row shows only while the incentive is on", () => {
  resetSettings();
  saveSettings({ incentiveOn: false }, "2026-12-01T10:00:00Z");
  assert.ok(!html("rider").includes("For each delivery"));
  saveSettings({ incentiveOn: true }, "2026-12-01T10:01:00Z");
  assert.ok(html("rider").includes("For each delivery"));
  resetSettings();
});
