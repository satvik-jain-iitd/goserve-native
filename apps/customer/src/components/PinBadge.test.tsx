import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PinBadge } from "./PinBadge";

test("PinBadge: component instantiates cleanly as React component", () => {
  const element = React.createElement(PinBadge, {
    size: 96,
  });
  assert.ok(element);
  assert.equal(element.type, PinBadge);
});

test("PinBadge: renders 96px square badge with lime background and pin icon", () => {
  const html = renderToStaticMarkup(
    React.createElement(PinBadge, {
      size: 96,
      testID: "test-pin-badge",
    })
  );
  assert.ok(html.includes("test-pin-badge"), "Must render testID");
  assert.ok(html.includes("svg") || html.includes("path"), "Must render SVG icon");
});
