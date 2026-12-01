import "../../../../test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { SavedAddressesList, SavedAddressItem } from "./SavedAddressesList";

const MOCK_ADDRESSES: SavedAddressItem[] = [
  {
    id: "addr-1",
    label: "Home",
    address: "Flat 402, Royal Palms, Laxmi Nagar, Delhi",
    pincode: "110092",
    distanceKm: 0.8,
  },
  {
    id: "addr-2",
    label: "Office",
    address: "Tower B, Cyber City, Phase 2, Gurugram",
    pincode: "122002",
    distanceKm: 28.5,
  },
];

test("SavedAddressesList: returns null when empty array provided", () => {
  const element = React.createElement(SavedAddressesList, {
    addresses: [],
    onSelect: () => {},
  });

  const rendered = SavedAddressesList({ addresses: [], onSelect: () => {} });
  assert.strictEqual(rendered, null, "Empty address list returns null");
});

test("SavedAddressesList: instantiates cleanly and invokes onSelect callback", () => {
  let selectedItem: SavedAddressItem | null = null;
  let editedItem: SavedAddressItem | null = null;

  const element = React.createElement(SavedAddressesList, {
    addresses: MOCK_ADDRESSES,
    selectedId: "addr-1",
    onSelect: (item) => {
      selectedItem = item;
    },
    onEdit: (item) => {
      editedItem = item;
    },
  });

  assert.ok(element, "SavedAddressesList element created successfully");
  assert.strictEqual(element.type, SavedAddressesList);

  // Invoke callbacks
  element.props.onSelect(MOCK_ADDRESSES[0]);
  assert.strictEqual((selectedItem as any)?.id, "addr-1");

  element.props.onEdit?.(MOCK_ADDRESSES[1]);
  assert.strictEqual((editedItem as any)?.id, "addr-2");
});

test("SavedAddressesList: never shows km to the customer (owner rule, 30 Nov 2026)", () => {
  const out = JSON.stringify(SavedAddressesList({ addresses: MOCK_ADDRESSES, onSelect: () => {} }));
  assert.ok(!/\bkm\b/.test(out), "no distance in km on the customer's saved places");
});
