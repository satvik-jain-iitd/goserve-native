import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { stage } from "../../../../tests/stage";
import LocationOffSheet, { locOffLayout } from "./LocationOffSheet";
import { sheetLayout, sheetFoot, inkType } from "@goserve/ui-components";
import { ink } from "@goserve/design-system";

const noop = () => {};
const base = { list: [], selectedId: null, why: "ask" as const, busy: false, onFind: noop, onPick: noop, onViewAll: noop, onSearch: noop, onClose: noop };
const html = (p = {}) => stage(React.createElement(LocationOffSheet, { ...base, ...p })).html;

test("LocationOffSheet: ask state shows title and current-location button", () => {
  const h = html();
  assert.ok(h.includes("Where to bring your food?"));
  assert.ok(h.includes("Use my current location"));
  assert.ok(h.includes("Search your area"));
});

test("LocationOffSheet: failed state shows retry and reason", () => {
  const h = html({ why: "denied" });
  assert.ok(h.includes("Try location again"));
  assert.ok(h.includes("Location is blocked for GoServe"));
});

test("LocationOffSheet: busy shows Finding you", () => {
  assert.ok(html({ busy: true }).includes("Finding you…"));
});

test("LocationOffSheet: saved address without pin says Set the pin", () => {
  const h = html({ list: [{ id: "1", label: "Home", address: "A", pin: "1", lat: null, lng: null }] });
  assert.ok(h.includes("Home") && h.includes("Set the pin") && h.includes("View all"));
});

test("LocationOffSheet: main button calls onFind, back calls onClose; after a refusal search is last", () => {
  let found = false, closed = false;
  const s = stage(React.createElement(LocationOffSheet, { ...base, onFind: () => { found = true; }, onClose: () => { closed = true; } }));
  s.modal().onRequestClose();
  s.press("locoff-find");
  assert.ok(found && closed);
  const btns = (o: string[]) => o.filter((id) => id.startsWith("locoff-"));
  assert.deepEqual(btns(s.order()), ["locoff-search", "locoff-find"]);
  assert.deepEqual(btns(stage(React.createElement(LocationOffSheet, { ...base, why: "denied" })).order()), ["locoff-find", "locoff-search"]);
});

test("LocationOffSheet: web's numbers (state location-off at 62d2cf4), Day and Night", () => {
  for (const theme of ["day", "night"] as const) {
    const t = ink(theme);
    const l = locOffLayout(t), sh = sheetLayout(t);
    assert.equal(sh.sheet.paddingTop, 24); assert.equal(sh.sheet.borderTopWidth, 1); assert.equal(sh.sheet.gap, 12);
    assert.equal(sh.sheet.borderTopLeftRadius, 6); assert.equal(sh.sheet.backgroundColor, t.color.card);
    assert.equal(sh.title.fontSize, 24); assert.equal(sh.title.lineHeight, 24);
    assert.equal(sh.button.marginTop, 12);
    assert.equal(l.how.minHeight, 40.6); assert.equal(l.how.fontSize, 14);
    assert.equal(l.row.minHeight, 56); assert.equal(l.row.paddingVertical, 8); assert.equal(l.row.gap, 12);
    assert.equal(l.title.fontSize, 16); assert.equal(l.sub.fontSize, 12);
    assert.equal(l.all.minHeight, 44); assert.equal(l.allText.fontFamily, inkType("body", 700, 14, 20.3).fontFamily); assert.equal(l.allText.color, t.color.mdPrimary);
  }
  // the foot: 24 above Android's gesture bar; on an iPhone the home bar's room, or 24
  assert.equal(sheetFoot("android", 24), 48); assert.equal(sheetFoot("ios", 34), 34); assert.equal(sheetFoot("ios", 0), 24);
});
