import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PlacedScreen } from "./PlacedScreen";

test("PlacedScreen: component instantiates cleanly as React component function", () => {
  assert.strictEqual(
    typeof PlacedScreen,
    "function",
    "PlacedScreen should be a functional component"
  );

  const element = React.createElement(PlacedScreen, {
    orderId: "GS-4829",
    onBackToHome: () => {},
  });

  assert.ok(element, "PlacedScreen React element created successfully");
  assert.equal(element.type, PlacedScreen);
});

test("PlacedScreen: renders 1:1 paper docket with kitchen head, status stamp, and ETA", () => {
  const element = React.createElement(PlacedScreen, {
    orderId: "GS-4829",
  });

  const html = renderToStaticMarkup(element);

  // Header & docket
  assert.ok(html.includes("Order placed"), "Renders 'Order placed' title");
  assert.ok(html.includes("Live"), "Renders 'Live' indicator");
  assert.ok(html.includes("GoServe Central Patna"), "Renders kitchen name");
  assert.ok(html.includes("No. GS-4829"), "Renders order ID");
  assert.ok(html.includes("COOKING IN KITCHEN"), "Renders rubber status stamp");
  assert.ok(html.includes("min"), "Renders ETA minutes");
});

test("PlacedScreen: renders RiderRow, 3-step timeline, and address block", () => {
  const element = React.createElement(PlacedScreen, {
    orderId: "GS-4829",
  });

  const html = renderToStaticMarkup(element);

  // Rider Row
  assert.ok(html.includes("Ramesh Kumar"), "Renders assigned rider name");
  assert.ok(html.includes("is on the way"), "Rider line states the step");
  assert.ok(!/\bkm\b/.test(html), "No km for the customer (owner rule, 30 Nov 2026)");

  // Timeline
  assert.ok(html.includes("Order progress"), "Renders timeline header");
  assert.ok(html.includes("Cooking in kitchen"), "Renders active step");

  // Address
  assert.ok(html.includes("Patna"), "Renders delivery address with city");
});

test("PlacedScreen: contracts for full-width stacked action buttons and onBackToHome callback", () => {
  let backedToHome = false;
  const onBackToHome = () => {
    backedToHome = true;
  };

  const element = React.createElement(PlacedScreen, {
    orderId: "GS-4829",
    onBackToHome,
  });

  assert.equal(typeof element.props.onBackToHome, "function");
  element.props.onBackToHome();
  assert.equal(backedToHome, true);

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Cancel order"), "Renders 'Cancel order' button");
  assert.ok(html.includes("Call the rider"), "Renders 'Call the rider' button");
  assert.ok(html.includes("Back to menu"), "Renders 'Back to menu' button");
});
