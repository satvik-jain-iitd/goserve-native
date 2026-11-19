import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GoIcon } from "./GoIcon";
import { Palette } from "@goserve/design-system";

test("GoIcon: exports all 27 canonical custom SVG icon components", () => {
  const iconNames = [
    "Pin",
    "Bell",
    "Search",
    "Back",
    "ChevronRight",
    "ChevronDown",
    "Phone",
    "Gps",
    "Map",
    "Close",
    "Check",
    "Home",
    "History",
    "User",
    "Scooter",
    "Lightning",
    "Leaf",
    "Spices",
    "ShieldCheck",
    "Kitchen",
    "Briefcase",
    "ThaliPlate",
    "RotiBread",
    "CurryBowl",
    "SaladBowl",
    "Sparkle",
    "Trash",
    "Filter",
    "Clock",
    "Chef",
  ] as const;

  assert.equal(Object.keys(GoIcon).length, 30, "GoIcon must define exactly 30 branded SVG icon properties");

  for (const name of iconNames) {
    const Component = GoIcon[name];
    assert.strictEqual(
      typeof Component,
      "function",
      `GoIcon.${name} should be a function component`
    );

    const element = React.createElement(Component, { size: 24, testID: `icon-${name}` });
    const html = renderToStaticMarkup(element);
    assert.ok(html.includes("<svg"), `GoIcon.${name} must render an SVG element`);
    assert.ok(html.includes('viewBox="0 0 24 24"'), `GoIcon.${name} must have standard 24x24 viewBox`);
  }
});

test("GoIcon: accepts custom color, size, strokeWidth, and style overrides", () => {
  const element = React.createElement(GoIcon.Pin, {
    size: 32,
    color: Palette.forestGreen,
    strokeWidth: 2.5,
    testID: "custom-pin",
  });

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes('width="32"'), "Must render overridden width 32");
  assert.ok(html.includes('height="32"'), "Must render overridden height 32");
  assert.ok(html.includes(`stroke="${Palette.forestGreen}"`), "Must render forestGreen stroke");
  assert.ok(html.includes('stroke-width="2.5"'), "Must render stroke-width 2.5");
});

test("GoIcon.Lightning: renders filled lightning polygon for 14-min SLA indicator", () => {
  const element = React.createElement(GoIcon.Lightning, {
    size: 16,
    color: Palette.forestGreen,
  });

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("<polygon"), "Lightning icon must render polygon points");
  assert.ok(html.includes(`fill="${Palette.forestGreen}"`), "Lightning icon default fill is forestGreen");
});
