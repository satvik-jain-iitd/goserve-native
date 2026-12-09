import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// react-native-web draws a Modal in a portal, which a static render cannot see. Show its children in place.
const modalPath = require.resolve("react-native-web/dist/cjs/exports/Modal");
require(modalPath);
require.cache[modalPath]!.exports = { __esModule: true, default: ({ children }: { children?: React.ReactNode }) => React.createElement(React.Fragment, null, children) };
const { DeliverToScreen, MenuSheet } = require("./DeliverToScreen") as typeof import("./DeliverToScreen");
import { goingBox, matchRows, lastUsed, type SavedAddress, type Recent } from "../lib/addresses";

const row = (over: Partial<SavedAddress> = {}): SavedAddress => ({ id: "a1", label: "Home", address: "Flat 302, Maurya Apartments, Boring Road, Patna", pin: "800001", lat: 25.612, lng: 85.1215, last_used_at: "2026-12-01T10:00:00Z", ...over });
const list = [row(), row({ id: "a2", label: "Office", address: "Fraser Road, Patna", last_used_at: "2026-12-01T12:00:00Z" }), row({ id: "a3", label: "Nani", address: "Kankarbagh, Patna", lat: null, lng: null })];
const recent: Recent = { id: "r1", name: "Dak Bungalow Crossing", address: "Fraser Road, Patna", pin: "800001", lat: 25.61, lng: 85.13 };
const noop = () => {};
const html = (props: Partial<React.ComponentProps<typeof DeliverToScreen>> = {}) =>
  renderToStaticMarkup(React.createElement(DeliverToScreen, { list: [], selectedId: null, onSelect: noop, onUseLocation: noop, onAddNew: noop, onEditOnMap: noop, onRemove: noop, onBack: noop, ...props }));

test("no saved address: web's words, in web's order", () => {
  const h = html();
  for (const w of ["Serving at", "0 saved", "Search an area or address", "Use current location", "Add new address", "No saved address yet"]) assert.ok(h.includes(w), w);
  assert.ok(h.indexOf("Search an area or address") < h.indexOf("Use current location"));
  assert.ok(h.indexOf("Use current location") < h.indexOf("Add new address"));
  assert.ok(h.indexOf("Add new address") < h.indexOf("No saved address yet"));
  assert.ok(!h.includes("Saved addresses</"), "no list head over an empty list");
  assert.ok(!h.includes("Recently searched"));
});

test("saved rows: two show, then View all; the picked one says Selected; a row with no pin says Set the pin", () => {
  const h = html({ list, selectedId: "a2" });
  assert.ok(h.includes("3 saved"));
  assert.ok(h.includes("Saved addresses"));
  assert.ok(h.includes("Serve at Home") && h.includes("Serve at Office"));
  assert.ok(!h.includes("Nani"), "the third row waits behind View all");
  assert.ok(h.includes("View all"));
  assert.equal(h.split("Selected").length - 1, 1);
  assert.ok(h.includes("Edit or remove Office"));
  const two = html({ list: [list[2]], selectedId: null });
  assert.ok(two.includes("Set the pin") && two.includes("Nani has no pin. Set the pin"));
  assert.ok(!two.includes("View all"));
});

test("owner rule: no distance anywhere, and never Delhi", () => {
  const h = html({ list, selectedId: "a1", recents: [recent] });
  assert.ok(!/\d\s?(km|m)\b/.test(h.replace(/<[^>]+>/g, " ")), "no km or m");
  assert.ok(!h.includes("Delhi"));
});

test("finding: the button says so", () => {
  const h = html({ finding: true });
  assert.ok(h.includes("Finding you…") && !h.includes("Use current location"));
});

test("the box: why the phone was not found, or Where you are now", () => {
  assert.deepEqual(goingBox(null, null), null);
  assert.deepEqual(goingBox(null, "Pin code 800001"), { title: "Where you are now", sub: "Pin code 800001", here: true });
  assert.deepEqual(goingBox("denied", "x"), { title: "Location is blocked for GoServe", sub: "Allow location for GoServe in settings, or search above.", here: false });
  assert.deepEqual(goingBox("slow", null), { title: "Your phone has not found you yet", sub: "Try again, or search above.", here: false });
  assert.deepEqual(goingBox("refused", null), { title: "You did not allow location", sub: "Allow it when your phone asks, or search above.", here: false });
  const here = html({ list, selectedId: "a1", current: "Pin code 800001" });
  assert.ok(here.includes("Where you are now") && here.includes("Pin code 800001"));
  assert.equal(here.split("Selected").length - 1, 1, "only the box says Selected");
  assert.ok(html({ why: "off" }).includes("Your phone&#x27;s location may be off"));
  assert.ok(html({ why: "switchOff" }).includes("Your phone&#x27;s location is off"));
});

test("recents: the same card, no menu", () => {
  const h = html({ list, selectedId: null, recents: [recent], recentId: "r1" });
  assert.ok(h.includes("Recently searched") && h.includes("Serve at Dak Bungalow Crossing"));
  assert.ok(h.indexOf("Saved addresses") < h.indexOf("Recently searched"));
  assert.ok(!h.includes("Edit or remove Dak"));
  assert.ok(!h.includes("Clear"));
});

test("no back arrow when there is nowhere to go back to", () => {
  assert.ok(!html({ onBack: undefined }).includes("deliver-to-back-button"));
});

test("typing filters the rows by label and address", () => {
  const words = (a: SavedAddress) => `${a.label} ${a.address}`;
  assert.deepEqual(matchRows(list, " fraser ", words).map((a) => a.id), ["a2"]);
  assert.deepEqual(matchRows(list, "NANI", words).map((a) => a.id), ["a3"]);
  assert.equal(matchRows(list, "", words).length, 3);
  assert.equal(matchRows(list, "zzz", words).length, 0);
  assert.equal(lastUsed(list)?.id, "a2");
  assert.equal(lastUsed([]), null);
});

test("the three-dot sheet: the label, Edit, then Remove", () => {
  const h = renderToStaticMarkup(React.createElement(MenuSheet, { a: list[0], onClose: noop, onEdit: noop, onRemove: noop }));
  assert.ok(h.includes("Home, edit or remove"));
  assert.ok(h.indexOf("Edit<") < h.indexOf("Remove<"));
});
