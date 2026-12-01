import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KitchenLocation, locationLine } from "./KitchenLocation";

const render = (p: object) => renderToStaticMarkup(React.createElement(KitchenLocation, { loc: null, onOpen: () => {}, ...p }));

test("KitchenLocation: no pin asks to set the location", () => {
  const html = render({});
  assert.ok(html.includes("Set the location"));
  assert.ok(html.includes("No location yet"));
});

test("KitchenLocation: a pin shows the first two parts of the address and the line", () => {
  const html = render({ loc: { lat: 25.61, lng: 85.14 }, address: "Boring Road, Patna, Bihar" });
  assert.ok(html.includes("Boring Road, Patna"));
  assert.ok(!html.includes("Bihar"));
  assert.ok(html.includes("25.6100, 85.1400"));
});

test("KitchenLocation: a pin with no address says Pinned on the map", () => {
  assert.ok(render({ loc: { lat: 1, lng: 2 } }).includes("Pinned on the map"));
});

test("locationLine: adds the set day when known", () => {
  assert.equal(locationLine({ lat: 1, lng: 2 }), "1.0000, 2.0000");
  assert.equal(locationLine({ lat: 1, lng: 2, at: "2026-11-05T10:00:00Z" }), "1.0000, 2.0000 · set 5 Nov");
});
