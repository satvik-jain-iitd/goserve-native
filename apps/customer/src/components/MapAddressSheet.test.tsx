import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MapAddressSheet } from "./MapAddressSheet";

const html = (props: Partial<React.ComponentProps<typeof MapAddressSheet>> = {}) =>
  renderToStaticMarkup(React.createElement(MapAddressSheet, { name: "Boring Road", rest: "Patna", served: true, confirmLabel: "Confirm & proceed", onConfirm: () => {}, onCurrentLocation: () => {}, ...props }));
const text = (h: string) => h.replace(/<[^>]+>/g, "|");

test("MapAddressSheet: web's order: Current Location, the place, the strip, the button", () => {
  const h = html();
  const at = ["Current Location", "Boring Road", "Patna", "We deliver here", "Confirm &amp; proceed"].map((w) => h.indexOf(w));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
});

test("MapAddressSheet: owner rule: the strip never says how far the kitchen is", () => {
  const t = text(html());
  assert.ok(t.includes("|We deliver here|"));
  assert.ok(!/\bkm\b|\d+ m\b|from the pin|mins/.test(t));
});

test("MapAddressSheet: a place no kitchen serves", () => {
  const h = html({ served: false });
  assert.ok(h.includes("Not in our area yet") && !h.includes("We deliver here"));
});

test("MapAddressSheet: the kicker, the failed read and the location note", () => {
  const h = html({ name: "Pin on the map", rest: "", kicker: "Editing Home", failed: true, note: "Your phone's location is off. Turn it on, or move the map to your place.", confirmLabel: "Save changes" });
  for (const w of ["Editing Home", "Pin on the map", "Could not read the address, the pin still counts", "move the map to your place", "Save changes"]) assert.ok(h.includes(w), w);
  assert.ok(!h.includes("OpenStreetMap"), "no credit for a map we drew ourselves");
});
