import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import LocationOffSheet from "./LocationOffSheet";

const noop = () => {};
const base = { list: [], selectedId: null, why: "ask" as const, busy: false, onFind: noop, onPick: noop, onViewAll: noop, onSearch: noop, onClose: noop };
// Modal renders nothing in SSR, so render its children directly.
const html = (p = {}) => renderToStaticMarkup((LocationOffSheet({ ...base, ...p }) as any).props.children);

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

test("LocationOffSheet: main button calls onFind, back calls onClose", () => {
  let found = false, closed = false;
  const modal: any = LocationOffSheet({ ...base, onFind: () => { found = true; }, onClose: () => { closed = true; } });
  modal.props.onRequestClose();
  const kids = modal.props.children.props.children.props.children.filter(Boolean);
  kids[kids.length - 1].props.onPress();
  assert.ok(found && closed);
});
