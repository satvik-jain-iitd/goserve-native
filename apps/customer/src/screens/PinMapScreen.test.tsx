import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import { PinMapScreen, PinLocation } from "./PinMapScreen";

test("PinMapScreen: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof PinMapScreen, "function");

  let backed = false;
  let searched = false;
  let confirmedLoc: PinLocation | null = null;

  const element = React.createElement(PinMapScreen, {
    onBack: () => {
      backed = true;
    },
    onSearch: () => {
      searched = true;
    },
    onConfirmLocation: (loc) => {
      confirmedLoc = loc;
    },
  });

  assert.ok(element);
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("data-testid=\"pin-map-screen\""), "Must render screen container");
  assert.ok(html.includes("data-testid=\"center-pin-dropper\""), "Must mount CenterPinDropper");
  assert.ok(html.includes("Search an area or address"), "Must render search placeholder");
  assert.ok(html.includes("Boring Road"), "Must display initial location area");
  assert.ok(html.includes("Move the map to set the pin"), "Must show move hint banner");
});

test("PinMapScreen: top search and back button props contract", () => {
  let backed = false;
  let searched = false;
  let confirmedLoc: PinLocation | null = null;

  const element = React.createElement(PinMapScreen, {
    initialLocation: {
      pin: "110092",
      area: "Preet Vihar",
      street: "Vikas Marg, Preet Vihar, Delhi",
    },
    onBack: () => {
      backed = true;
    },
    onSearch: () => {
      searched = true;
    },
    onConfirmLocation: (loc) => {
      confirmedLoc = loc;
    },
  });

  assert.ok(element);
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Preet Vihar"), "Must render custom area name");
});

test("PinMapScreen: initial location and confirmation props check", () => {
  let confirmedLoc: PinLocation | null = null;

  const element = React.createElement(PinMapScreen, {
    initialLocation: {
      pin: "110092",
      area: "Nirman Vihar",
      street: "Near V3S Mall, Nirman Vihar",
    },
    onConfirmLocation: (loc) => {
      confirmedLoc = loc;
    },
  });

  assert.ok(element);
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Nirman Vihar"), "Must render Nirman Vihar area");
  assert.ok(html.includes("Near V3S Mall"), "Must render street subtitle");
  assert.ok(html.includes("Confirm &amp; proceed") || html.includes("Confirm & proceed"), "Must render CTA button");
});
