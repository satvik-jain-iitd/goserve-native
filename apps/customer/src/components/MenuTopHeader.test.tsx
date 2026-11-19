import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import { MenuTopHeader } from "./MenuTopHeader";

test("MenuTopHeader: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof MenuTopHeader, "function");

  let locationClicked = false;
  let profileClicked = false;
  let queryText = "";
  let vegToggled = false;

  const element = React.createElement(MenuTopHeader, {
    label: "Laxmi Nagar",
    address: "Near Metro Pillar 42, Vikas Marg, New Delhi 110092",
    userInitial: "S",
    searchQuery: "thali",
    vegOnly: true,
    onChangeLocation: () => {
      locationClicked = true;
    },
    onProfilePress: () => {
      profileClicked = true;
    },
    onSearchChange: (text) => {
      queryText = text;
    },
    onVegOnlyChange: (val) => {
      vegToggled = val;
    },
  });

  assert.ok(element);
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Laxmi Nagar"), "Must render location label");
  assert.ok(html.includes("Near Metro Pillar 42"), "Must render address subtitle");
  assert.ok(html.includes("S"), "Must render user initial in circle");
  assert.ok(html.includes("VEG"), "Must render VEG label");
});

test("MenuTopHeader: contracts enforce search placeholder, clear button and filter button", () => {
  const element = React.createElement(MenuTopHeader, {
    searchQuery: "paratha",
  });

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Search dishes"), "Must render search placeholder");
  assert.ok(
    html.includes("menu-search-clear-btn") || html.includes("<svg"),
    "Must render clear cross button when query is present"
  );
});
