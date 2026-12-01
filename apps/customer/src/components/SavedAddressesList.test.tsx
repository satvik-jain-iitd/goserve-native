import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SavedAddressesList } from "./SavedAddressesList";
import type { SavedAddress } from "../lib/addresses";

const rows: SavedAddress[] = [
  { id: "a1", label: "Home", address: "Flat 302, Boring Road, Patna", pin: "800001", lat: 25.612, lng: 85.1215, last_used_at: "2026-12-01T10:00:00Z" },
  { id: "a2", label: "Shop", address: "Fraser Road, Patna", pin: "800001", lat: null, lng: null, last_used_at: "2026-12-01T09:00:00Z" },
];
const html = (props: Partial<React.ComponentProps<typeof SavedAddressesList>> = {}) =>
  renderToStaticMarkup(React.createElement(SavedAddressesList, { rows, pickedId: "a1", onSelect: () => {}, onMenu: () => {}, ...props }));

test("SavedAddressesList: head, rows, Selected, the menu label", () => {
  const h = html();
  assert.ok(h.includes("Saved addresses"));
  assert.ok(h.includes("Serve at Home") && h.includes("Flat 302, Boring Road, Patna"));
  assert.equal(h.split("Selected").length - 1, 1);
  assert.ok(h.includes("Edit or remove Home") && h.includes("Edit or remove Shop"));
  assert.ok(!h.includes("View all"));
});

test("SavedAddressesList: a row with no pin says Set the pin, not its address", () => {
  const h = html();
  assert.ok(h.includes("Shop has no pin. Set the pin"));
  assert.ok(!h.includes("Fraser Road"));
});

test("SavedAddressesList: the search head and View all", () => {
  const h = html({ head: "Saved · 2 match", onViewAll: () => {} });
  assert.ok(h.includes("Saved · 2 match") && h.includes("View all"));
});
