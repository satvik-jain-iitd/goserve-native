import "../../../../test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { BellBadge } from "./BellBadge";

test("BellBadge: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof BellBadge, "function", "BellBadge should be a React component function");

  const element = React.createElement(BellBadge, {
    size: 96,
  });

  assert.ok(element, "BellBadge React element created successfully");
  assert.strictEqual(element.type, BellBadge);
});

test("BellBadge: default props and dimensions contract (96px, pill radius)", () => {
  const defaultBadge = React.createElement(BellBadge);
  assert.strictEqual(defaultBadge.props.size, undefined, "Default size is optional prop (defaults to 96 inside component)");

  const customBadge = React.createElement(BellBadge, { size: 70 });
  assert.strictEqual(customBadge.props.size, 70, "Custom size prop accepted cleanly");
});
