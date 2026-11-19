import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import { MapAddressSheet } from "./MapAddressSheet";

test("MapAddressSheet: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof MapAddressSheet, "function");

  let confirmed = false;
  const element = React.createElement(MapAddressSheet, {
    title: "Laxmi Nagar Metro",
    subtitle: "Vikas Marg, Block U, Laxmi Nagar, New Delhi",
    isServed: true,
    kitchenName: "Shakarpur Cloud Kitchen",
    etaMinutes: 22,
    confirmLabel: "Confirm delivery location",
    onConfirm: () => {
      confirmed = true;
    },
  });

  assert.ok(element);
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Laxmi Nagar Metro"), "Must render title");
  assert.ok(html.includes("Vikas Marg, Block U"), "Must render subtitle");
  assert.ok(
    html.includes("Served from Shakarpur Cloud Kitchen · 22 mins"),
    "Must render served strip"
  );
  assert.ok(html.includes("<svg"), "Must render branded SVG icon");
  assert.ok(html.includes("Confirm delivery location"), "Must render custom confirmLabel");
});

test("MapAddressSheet: unserved state renders outside delivery zone warning", () => {
  const element = React.createElement(MapAddressSheet, {
    title: "Connaught Place",
    subtitle: "Block A, Inner Circle, New Delhi",
    isServed: false,
    onConfirm: () => {},
  });

  const html = renderToStaticMarkup(element);
  assert.ok(
    html.includes("Outside delivery zone · 2.5 km limit"),
    "Must render unserved strip warning"
  );
  assert.ok(html.includes("<svg"), "Must render branded SVG icon");
});

test("MapAddressSheet: triggers onConfirm callback prop", () => {
  let confirmed = false;
  const sheet = MapAddressSheet({
    title: "Home",
    subtitle: "Sector 62, Noida",
    onConfirm: () => {
      confirmed = true;
    },
  });

  assert.ok(sheet);
  // Find the button with onPress in children
  const children = Array.isArray(sheet.props.children)
    ? sheet.props.children.flat()
    : [sheet.props.children];
  const confirmBtn = children.find(
    (c: any) => c && c.props && typeof c.props.onPress === "function"
  );
  assert.ok(confirmBtn, "Confirm button must exist");
  confirmBtn.props.onPress();
  assert.strictEqual(confirmed, true, "onConfirm should be called on button press");
});
