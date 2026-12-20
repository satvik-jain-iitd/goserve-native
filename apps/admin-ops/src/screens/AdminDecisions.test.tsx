import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminDecisions } from "./AdminDecisions";

test("AdminDecisions: shows Rules as the checked engine", () => {
  const html = renderToStaticMarkup(React.createElement(AdminDecisions));
  assert.ok(html.includes("admin-decisions"));
  assert.ok(html.includes("engine-rules"));
  assert.ok(html.includes("Rules"));
  assert.ok(html.includes("Who picks the rider for each ready order."));
});

test("AdminDecisions: takes a custom testID", () => {
  const html = renderToStaticMarkup(React.createElement(AdminDecisions, { testID: "x-dec" }));
  assert.ok(html.includes("x-dec"));
});

test("N-11 (CR-0024): the rules page sits in the shared scroll cue", () => {
  const h = renderToStaticMarkup(React.createElement(AdminDecisions));
  assert.match(h, /data-testid="rules-cue"/);
  assert.doesNotMatch(h, /See below/);
});
