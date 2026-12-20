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
  assert.deepEqual(goingBox("denied", "x"), { title: "Location is blocked for GoServe", sub: "Turn it on in settings, or search above.", here: false });   // web story 1734: the short line
  assert.deepEqual(goingBox("either", null), { title: "Location is off or not allowed", sub: "Turn it on in settings, or search above.", here: false });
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

// Parity pass 1 (states deliver-to and deliver-empty at web 62d2cf4, measured as a phone draws them).
test("Deliver to: the page's numbers are web's, Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { deliverLayout } = require("./DeliverToScreen");
  const { headLayout } = require("@goserve/ui-components");
  const { cardLayout } = require("../components/SavedAddressesList");
  const d = deliverLayout(ink("day")), n = deliverLayout(ink("night")), h = headLayout(ink("day")), c = cardLayout(ink("day"));
  // header 0, 0, 412 x 69; Back 44 at x 20; the title at x 72, Bricolage 800 24 in the action colour; "2 saved" DM Mono 12
  assert.deepStrictEqual([h.head.paddingHorizontal, h.head.paddingBottom, h.head.gap, h.back.width, h.title.fontSize, h.title.color, h.meta.fontSize], [20, 12, 8, 44, 24, "#45654e", 12]);
  // the search box 16, 85, 380 x 48; the cards from y 149: 14 inside, 22 icon, 8, the words 16 / 600
  assert.deepStrictEqual([d.scroll.paddingTop, d.scroll.paddingHorizontal, d.scroll.gap, h.search.minHeight, h.search.paddingHorizontal, h.search.gap, h.search.borderColor], [16, 16, 16, 48, 14, 10, "#45654e"]);
  assert.deepStrictEqual([d.card.padding, d.card.gap, d.card.borderRadius, d.card.backgroundColor, n.card.backgroundColor, d.cardText.fontSize, d.cardText.lineHeight], [14, 8, 6, "#ffffff", "#1c2740", 16, 23.2]);
  // the rows: 14 and 16 inside, a 56 box in the surface variant, 17 / 600 names, 14 / 18.9 addresses; 85 high with the line
  assert.deepStrictEqual([c.row.paddingVertical, c.row.paddingHorizontal, c.row.gap, c.chip.width, c.chip.backgroundColor, c.title.fontSize, c.sub.lineHeight, c.card.borderRadius, c.head.letterSpacing], [14, 16, 12, 56, "#bfcfb4", 17, 18.9, 16, 0.96]);
  assert.equal(14 + 56 + 14 + 1, 85);
  // the box "Where you are now": 14 inside, corners 12; the empty state 40 under it with a 56 round
  assert.deepStrictEqual([d.going.padding, d.going.borderRadius, d.goingT.fontSize, d.goingSub.fontSize, d.empty.paddingTop, d.emptyIcon.width, d.emptyText.fontSize], [14, 12, 16, 14, 40, 56, 20]);
  // the undo bar 56 high, 16 from the sides, the ink with the page's colour on it
  assert.deepStrictEqual([d.undo.minHeight, d.undo.left, d.undo.borderRadius, d.undo.backgroundColor, d.undoText.color], [56, 16, 12, "#263528", "#e4e6d9"]);
});


test("story 1608: the row the phone is at comes first, with web's arrow and the word here; no distance anywhere", () => {
  // the phone stands at Office's point: Office moves above Home, carries "here", and Home keeps Selected
  const h = html({ list, selectedId: "a1", here: { lat: 25.612, lng: 85.1215 } });
  // a1 (Home) and a2 (Office) share a point here, so used-last decides: a2, used at 12:00
  assert.ok(h.indexOf("Serve at Office") < h.indexOf("Serve at Home"), "the here row is first");
  assert.equal((h.match(/>here</g) ?? []).length, 1, "one row says here");
  assert.ok(!/\d\s?(m|km)\b/.test(h.replace(/Rs \d+/g, "")), "no distance");
  // far from every row: no row says here, and the order is the list's
  const far = html({ list, selectedId: "a1", here: { lat: 26.5, lng: 85.1 } });
  assert.ok(!far.includes(">here<"));
  assert.ok(far.indexOf("Serve at Home") < far.indexOf("Serve at Office"));
});

test("the search (state deliver-to-search): the typed words bold in the rows, Saved · n match, Places · n found with web's tags", () => {
  const found = [
    { id: "p1", name: "Green Park", address: "Green Park, Delhi, 110016", pin: "110016", lat: 28.56, lng: 77.21, served: true },
    { id: "p2", name: "Green Park Extension", address: "Green Park Extension, Delhi, 110049", pin: "110049", lat: 28.56, lng: 77.2, served: false },
    { id: "p3", name: "Green Park Market", address: "Delhi", pin: "", lat: 28.5, lng: 77.2 },
  ];
  const saved = [row({ id: "s1", label: "Home", address: "Z-4, Green Park Extension, New Delhi" }), row({ id: "s2", label: "Office", address: "Tower B, Connaught Place" })];
  const h = html({ list: saved, selectedId: "s1", start: { query: "Green Park", places: found } });
  assert.ok(h.includes("Saved · 1 match") && h.includes("Places · 3 found"));
  assert.ok(/Z-4, <span[^>]*>Green Park<\/span> Extension, New Delhi/.test(h), "the match in the address is drawn bold");
  assert.ok(h.includes("We deliver here") && h.includes("Not yet"));
  assert.equal((h.match(/We deliver here|Not yet/g) ?? []).length, 2, "a place whose answer is not known has no tag");
  assert.ok(!h.includes("Use current location"), "while typing only the results show");
});

test("View all opened (state deliver-all) and a row removed with Undo open (state deliver-removed)", () => {
  const five = [0, 1, 2, 3, 4].map((i) => row({ id: `a${i}`, label: `Place ${i}`, last_used_at: `2026-12-01T1${9 - i}:00:00Z` }));
  assert.ok(!html({ list: five, selectedId: "a0" }).includes("Place 4"), "three rows, then View all");
  assert.ok(html({ list: five, selectedId: "a0", start: { all: true } }).includes("Place 4"));
  const r = html({ list: list.slice(0, 3), selectedId: "a1", start: { gone: { id: "a1", left: 6 } } });
  assert.ok(r.includes("Home removed") && r.includes("6 sec") && r.includes("Undo"));
  assert.ok(!r.includes("Serve at Home"), "the removed row leaves the list at once");
  assert.ok(r.includes("2 saved"));
});

test("N-08 (CR-0024): Serving at's list sits in the shared scroll cue; nothing shows before it is measured", () => {
  const h = html({ list: [row()] });
  assert.ok(h.indexOf('data-testid="deliver-to-cue"') >= 0 && h.indexOf('data-testid="deliver-to-cue"') < h.indexOf('data-testid="deliver-to-search-input"'), "the search and rows are inside the cue");
  assert.doesNotMatch(h, /See below/);
});

// N-18 (owner note 7a, D3 = side by side as web, 20 Dec): web ui.css .ui-two-cards: two equal tiles in one row, 12 apart;
// each label keeps two lines (story 1530), so "Finding you…" does not change the tile's height.
test("N-18: Use current location and Add new address are two tiles in one row", () => {
  const h = html({ list });
  const row = h.indexOf('data-testid="deliver-to-adds"');
  assert.ok(row >= 0, "the row of tiles");
  assert.ok(row < h.indexOf('data-testid="use-current-location-button"') && h.indexOf('data-testid="use-current-location-button"') < h.indexOf('data-testid="add-new-address-button"'));
  const { ink } = require("@goserve/design-system");
  const d = require("./DeliverToScreen").deliverLayout(ink("day"));
  assert.deepStrictEqual([d.adds.flexDirection, d.adds.gap, d.card.flex, d.card.minWidth, d.card.alignItems, d.cardText.minHeight], ["row", 12, 1, 0, "flex-start", 2 * 23.2]);
});
