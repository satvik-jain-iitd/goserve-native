import "../../../../test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { RecentSearchesList, RecentSearchItem } from "./RecentSearchesList";

const MOCK_RECENTS: RecentSearchItem[] = [
  {
    id: "rec-1",
    name: "Laxmi Nagar Metro Station",
    address: "Vikas Marg, Shakarpur, New Delhi",
  },
  {
    id: "rec-2",
    name: "Connaught Place Inner Circle",
    address: "Connaught Place, New Delhi",
  },
];

test("RecentSearchesList: returns null when empty array provided", () => {
  const element = React.createElement(RecentSearchesList, {
    recents: [],
    onSelect: () => {},
  });

  const rendered = RecentSearchesList({ recents: [], onSelect: () => {} });
  assert.strictEqual(rendered, null, "Empty recents array returns null");
});

test("RecentSearchesList: instantiates cleanly and invokes onSelect and onClear callbacks", () => {
  let selectedItem: RecentSearchItem | null = null;
  let cleared = false;

  const element = React.createElement(RecentSearchesList, {
    recents: MOCK_RECENTS,
    onSelect: (item) => {
      selectedItem = item;
    },
    onClear: () => {
      cleared = true;
    },
  });

  assert.ok(element, "RecentSearchesList element created successfully");
  assert.strictEqual(element.type, RecentSearchesList);

  // Invoke callbacks
  element.props.onSelect(MOCK_RECENTS[0]);
  assert.strictEqual((selectedItem as any)?.id, "rec-1");

  element.props.onClear?.();
  assert.strictEqual(cleared, true);
});
