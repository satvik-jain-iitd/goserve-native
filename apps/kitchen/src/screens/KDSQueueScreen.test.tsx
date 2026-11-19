import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KDSQueueScreen } from "./KDSQueueScreen";

test("KDSQueueScreen: component instantiates cleanly as React component", () => {
  assert.strictEqual(
    typeof KDSQueueScreen,
    "function",
    "KDSQueueScreen should be a functional component"
  );

  const element = React.createElement(KDSQueueScreen);
  assert.ok(element, "KDSQueueScreen element created");
  assert.equal(element.type, KDSQueueScreen);
});

test("KDSQueueScreen: renders top HUD bar, hub title, and 3-column navigation tabs", () => {
  const element = React.createElement(KDSQueueScreen);
  const html = renderToStaticMarkup(element);

  // Top Bar Hub Header
  assert.ok(html.includes("KITCHEN HUB #1"), "Must render kitchen hub number");
  assert.ok(html.includes("Laxmi Nagar Dark Kitchen"), "Must render kitchen subtitle");
  assert.ok(html.includes("86 Items"), "Must render 86 inventory button");
  assert.ok(html.includes("OPEN"), "Must render kitchen open status indicator");

  // Tabs
  assert.ok(html.includes("Incoming"), "Must render Incoming column tab");
  assert.ok(html.includes("Cooking"), "Must render Cooking column tab");
  assert.ok(html.includes("Ready"), "Must render Ready column tab");
});
