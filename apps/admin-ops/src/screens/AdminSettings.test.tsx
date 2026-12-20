import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminSettings, settingsTitle } from "./AdminSettings";

test("AdminSettings: lists every row, Ops and Health included", () => {
  const html = renderToStaticMarkup(React.createElement(AdminSettings, { onOpen: () => {}, me: null }));
  for (const k of ["pay", "rules", "sim", "ops", "health", "feedback"]) assert.ok(html.includes(`settings-row-${k}`), k);
  assert.ok(!html.includes("settings-signout"), "no You group when signed out");
});

test("AdminSettings: shows the state line and who is signed in", () => {
  const html = renderToStaticMarkup(
    React.createElement(AdminSettings, { onOpen: () => {}, me: { first: "Satvik", email: "a@b.in" }, lines: { pay: "Cash and UPI" } })
  );
  assert.ok(html.includes("Cash and UPI"));
  assert.ok(html.includes("Signed in as"));
  assert.ok(html.includes("a@b.in"));
});

test("AdminSettings: settingsTitle names each view", () => {
  assert.equal(settingsTitle("rules"), "Rider rules");
  assert.equal(settingsTitle("ops"), "Ops");
  assert.equal(settingsTitle("health"), "Health");
});

test("N-11 (CR-0024): Settings sits in the shared scroll cue", () => {
  const h = renderToStaticMarkup(React.createElement(AdminSettings, { onOpen: () => {}, me: null }));
  assert.match(h, /data-testid="settings-cue"/);
  assert.doesNotMatch(h, /See below/);
});
