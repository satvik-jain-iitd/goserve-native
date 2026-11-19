import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ControlTowerScreen } from "./ControlTowerScreen";

test("ControlTowerScreen: component instantiates cleanly as React component", () => {
  assert.strictEqual(
    typeof ControlTowerScreen,
    "function",
    "ControlTowerScreen should be a functional component"
  );

  const element = React.createElement(ControlTowerScreen);
  assert.ok(element, "ControlTowerScreen element created");
  assert.equal(element.type, ControlTowerScreen);
});

test("ControlTowerScreen: renders control tower header, revenue, SLA metrics, and geofence", () => {
  const element = React.createElement(ControlTowerScreen);
  const html = renderToStaticMarkup(element);

  // Top header
  assert.ok(html.includes("GOSERVE CONTROL TOWER"), "Must render control tower title");
  assert.ok(html.includes("Laxmi Nagar Hub #1"), "Must render hub location");
  assert.ok(html.includes("Geofence"), "Must render geofence manager action");

  // Metric Cards
  assert.ok(html.includes("REVENUE TODAY"), "Must render revenue metric card");
  assert.ok(html.includes("AVG SLA TIME"), "Must render SLA metric card");
  assert.ok(html.includes("ACTIVE RIDERS"), "Must render active riders count");
  assert.ok(html.includes("KITCHEN CREW"), "Must render kitchen crew count");
});
