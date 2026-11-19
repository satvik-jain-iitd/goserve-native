import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RiderHomeScreen } from "./RiderHomeScreen";

test("RiderHomeScreen: component instantiates cleanly as React component", () => {
  assert.strictEqual(
    typeof RiderHomeScreen,
    "function",
    "RiderHomeScreen should be a functional component"
  );

  const element = React.createElement(RiderHomeScreen);
  assert.ok(element, "RiderHomeScreen element created");
  assert.equal(element.type, RiderHomeScreen);
});

test("RiderHomeScreen: renders rider HUD, earnings card, cash in hand, and duty status", () => {
  const element = React.createElement(RiderHomeScreen);
  const html = renderToStaticMarkup(element);

  // Top Bar HUD
  assert.ok(html.includes("Ramesh Singh"), "Must render rider name");
  assert.ok(html.includes("Hero Electric"), "Must render vehicle information");
  assert.ok(html.includes("DUTY"), "Must render duty status label");

  // Earnings & Cash HUD
  assert.ok(html.includes("TODAY&#x27;S EARNINGS") || html.includes("EARNINGS"), "Must render today's earnings header");
  assert.ok(html.includes("CASH IN HAND"), "Must render cash in hand card");
});
