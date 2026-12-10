import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KitchenLocation, locationLine } from "./KitchenLocation";

const render = (p: object) => renderToStaticMarkup(React.createElement(KitchenLocation, { loc: null, name: "Sampletown chhole bhature", pins: ["900001"], onChange: () => {}, reverse: async () => null, ...p }));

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

import { KitchenPin, kitchenCard } from "./KitchenPin";

test("KitchenPin (web kitchen mode, board A12): the kicker, Pin on the map, Save location; no search, no hint", () => {
  const h = renderToStaticMarkup(React.createElement(KitchenPin, { start: { lat: 28.6139, lng: 77.209 }, kicker: "Location of Sampletown chhole bhature", pins: ["900001"], onBack: () => {}, onPoint: () => {} }));
  const at = ["Current Location", "Location of Sampletown chhole bhature", "Pin on the map", "Save location", "© OpenStreetMap contributors"].map((w) => h.indexOf(w));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  assert.ok(!h.includes("Search an area or address") && !h.includes("Move the map to set the pin"));
});

test("KitchenPin's card: the first part as the name, the whole words under it, Inside <pin> for the kitchen's own pin codes", () => {
  assert.deepEqual(kitchenCard(null, ["900001"]), { name: "Pin on the map", addr: "", strips: [] });
  const w = { address: "Sample Garden Colony, Sample Road, Sampletown", pin: "900001" };
  assert.deepEqual(kitchenCard(w, ["900001"]), { name: "Sample Garden Colony", addr: w.address, strips: [{ kind: "ready", text: "Inside 900001" }] });
  assert.deepEqual(kitchenCard(w, ["900002"]).strips, []);
});

test("KitchenLocation: the row opens its own pin map (in place of a callback)", () => {
  const closed = render({});
  assert.ok(!closed.includes("Save location"));
  const RN = require("react-native");   // a Modal is a portal, which a static render leaves out: draw it in place for the check
  const real = RN.Modal;
  RN.Modal = ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible ? children : null);
  const open = render({ open: true });
  RN.Modal = real;
  assert.ok(open.includes("Save location") && open.includes("Location of Sampletown chhole bhature"));
});
