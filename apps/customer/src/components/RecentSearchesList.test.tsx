import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RecentSearchesList } from "./RecentSearchesList";
import type { Recent } from "../lib/addresses";

const rows: Recent[] = [{ id: "r1", name: "Dak Bungalow Crossing", address: "Fraser Road, Patna", pin: "800001", lat: 25.61, lng: 85.13 }];
const html = (props: Partial<React.ComponentProps<typeof RecentSearchesList>> = {}) =>
  renderToStaticMarkup(React.createElement(RecentSearchesList, { rows, selectedId: null, onSelect: () => {}, ...props }));

test("RecentSearchesList: nothing for an empty list", () => {
  assert.equal(html({ rows: [] }), "");
});

test("RecentSearchesList: head, name, address; no menu, no Clear", () => {
  const h = html();
  assert.ok(h.includes("Recently searched") && h.includes("Serve at Dak Bungalow Crossing") && h.includes("Fraser Road, Patna"));
  assert.ok(!h.includes("Edit or remove") && !h.includes("Clear") && !h.includes("Selected"));
});

test("RecentSearchesList: the place now says Selected; View all has its own label", () => {
  const h = html({ selectedId: "r1", onViewAll: () => {} });
  assert.ok(h.includes("Selected") && h.includes("View all recent searches"));
});
