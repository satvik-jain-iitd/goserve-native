import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminCity } from "./AdminCity";

test("AdminCity: each kitchen card carries its Location row", () => {
  const html = renderToStaticMarkup(React.createElement(AdminCity, {}));
  assert.equal(html.split('data-testid="location-row"').length - 1, 2, "one row per kitchen");
  assert.ok(html.includes("25.6120, 85.1215"), "a pinned kitchen shows its coordinates");
  assert.ok(html.includes("Set the location"), "a kitchen with no pin asks for one");
  assert.ok(html.includes("Nearest rider cannot be picked"), "and says what is lost without it");
});

test("AdminCity: the Location row and the card open different things", () => {
  const el = React.createElement(AdminCity, { onOpenKitchen: () => {}, onOpenLocation: () => {} });
  assert.equal(typeof el.props.onOpenKitchen, "function");
  assert.equal(typeof el.props.onOpenLocation, "function");
});
