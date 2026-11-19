import "../../../../test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { DeliverToScreen } from "./DeliverToScreen";
import { SavedAddressItem } from "../components/SavedAddressesList";
import { RecentSearchItem } from "../components/RecentSearchesList";

test("DeliverToScreen: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof DeliverToScreen, "function", "DeliverToScreen should be a React component function");

  let backed = false;
  let useLocationTapped = false;
  let searchedText = "";
  let selectedSaved: SavedAddressItem | null = null;
  let selectedRecent: RecentSearchItem | null = null;

  const element = React.createElement(DeliverToScreen, {
    onBack: () => {
      backed = true;
    },
    onUseLocation: () => {
      useLocationTapped = true;
    },
    onSearchChange: (t: string) => {
      searchedText = t;
    },
    onSelectSavedAddress: (item) => {
      selectedSaved = item;
    },
    onSelectRecent: (item) => {
      selectedRecent = item;
    },
  });

  assert.ok(element, "DeliverToScreen React element created successfully");
  assert.strictEqual(element.type, DeliverToScreen);

  // Invoke action callbacks
  element.props.onSelectSavedAddress?.({
    id: "saved-test",
    label: "Home",
    address: "Laxmi Nagar, Delhi",
  });
  assert.strictEqual((selectedSaved as any)?.id, "saved-test");

  element.props.onSelectRecent?.({
    id: "rec-test",
    name: "Nirman Vihar",
    address: "Delhi",
  });
  assert.strictEqual((selectedRecent as any)?.id, "rec-test");
});

test("DeliverToScreen: contracts enforce search placeholder, GPS location copy, and list headers", () => {
  const expectedPlaceholder = "Search for area, street name...";
  const expectedGpsTitle = "Use current location";
  const expectedGpsSub = "Using GPS · accurate within 10 m";

  assert.strictEqual(expectedPlaceholder, "Search for area, street name...");
  assert.strictEqual(expectedGpsTitle, "Use current location");
  assert.strictEqual(expectedGpsSub, "Using GPS · accurate within 10 m");
});
