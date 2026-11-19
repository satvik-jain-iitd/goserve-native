import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BillScreen } from "./BillScreen";
import { CartProvider } from "../state/CartContext";

test("BillScreen: component instantiates cleanly as React component", () => {
  const element = React.createElement(
    CartProvider,
    null,
    React.createElement(BillScreen, {
      onBack: () => {},
      onOrderPlaced: () => {},
    })
  );
  assert.ok(element);
});

test("BillScreen: renders empty state when cart has no items", () => {
  const html = renderToStaticMarkup(
    React.createElement(
      CartProvider,
      null,
      React.createElement(BillScreen, {
        onBack: () => {},
        onOrderPlaced: () => {},
      })
    )
  );
  assert.ok(html.includes("Your plate is empty"), "Empty plate message must display");
  assert.ok(html.includes("Browse Menu"), "Must contain Browse Menu button");
});
