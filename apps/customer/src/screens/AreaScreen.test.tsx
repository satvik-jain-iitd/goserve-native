import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AreaScreen, areaAsk } from "./AreaScreen";

const noop = () => {};
const html = (props: Partial<React.ComponentProps<typeof AreaScreen>> = {}) =>
  renderToStaticMarkup(React.createElement(AreaScreen, { onMap: noop, onSearch: noop, ...props }));

test("the ask: web's words; search is the outline button, the phone's place is the filled one, last", () => {
  const h = html();
  for (const w of ["Hot meals from our kitchen for you in 20 mins", "Where does the food go?", "We use it only to find your address", "and the kitchen near you.", "Search for my address", "Use my current location"]) assert.ok(h.includes(w), w);
  assert.ok(h.indexOf("Search for my address") < h.indexOf("Use my current location"));
  assert.ok(!h.includes("Finding your kitchen"));
});

test("the kitchen could not be read: the line, Search, then Try again", () => {
  const h = html({ error: "We could not read the kitchen. Check your internet." });
  assert.ok(h.includes("We could not read the kitchen. Check your internet."));
  assert.ok(h.indexOf("Search for my address") < h.indexOf("Try again"));
  assert.ok(!h.includes("Use my current location"));
});

test("finding: the saved line, and no buttons", () => {
  const h = html({ finding: { onLeft: noop } });
  for (const w of ["Finding your kitchen", "Your address is saved.", "The menu opens in a moment."]) assert.ok(h.includes(w), w);
  assert.ok(!h.includes("Search for my address") && !h.includes("Use my current location"));
});

test("areaAsk: every state's line and buttons", () => {
  const search = { label: "Search for my address", act: "search", disabled: false };
  assert.deepEqual(areaAsk({ why: null, locating: false }), { line: null, alert: false, top: search, main: { label: "Use my current location", act: "locate", disabled: false } });
  assert.deepEqual(areaAsk({ why: null, locating: true }).main, { label: "Finding you…", act: "locate", disabled: true });
  assert.deepEqual(areaAsk({ why: "denied", locating: false }), { line: "Location is off or blocked. Turn on location in your phone settings, or search for your address.", alert: false, top: { label: "Try location again", act: "locate", disabled: false }, main: search });
  assert.deepEqual(areaAsk({ why: "slow", locating: true }).top, { label: "Finding you…", act: "locate", disabled: true });
  assert.equal(areaAsk({ why: "none", locating: false }).line, "We could not find where you are. Try again, or search for your address.");
  assert.deepEqual(areaAsk({ error: "No internet.", why: "off", locating: false, busy: true }), { line: "No internet.", alert: true, top: search, main: { label: "Try again", act: "retry", disabled: true } });
});
