import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import { HomeScreen, CATEGORY_METADATA } from "./HomeScreen";
import { CartProvider } from "../state/CartContext";

test("HomeScreen: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof HomeScreen, "function");

  const element = React.createElement(
    CartProvider,
    null,
    React.createElement(HomeScreen, {
      onNavigateToCart: () => {},
      onNavigateToTracking: () => {},
      onNavigateToHistory: () => {},
      onNavigateToAccount: () => {},
      onOpenAreaModal: () => {},
      onSelectCustomizableItem: () => {},
    })
  );

  assert.ok(element);
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Deliver to"), "Must render delivery bar header");
  assert.ok(html.includes("14 MINS"), "Must render 14 MINS delivery SLA badge");
  assert.ok(html.includes("Search dal, thali, paratha..."), "Must render search bar");
});

test("HomeScreen: marquee category filters have icons and proper labels", () => {
  assert.strictEqual(CATEGORY_METADATA["Daily Thalis"].label, "Thali");
  assert.strictEqual(typeof CATEGORY_METADATA["Daily Thalis"].renderIcon, "function");
  assert.strictEqual(CATEGORY_METADATA["Breads & Rotis"].label, "Roti & Breads");
  assert.strictEqual(typeof CATEGORY_METADATA["Breads & Rotis"].renderIcon, "function");
  assert.strictEqual(CATEGORY_METADATA["Home-Style Sabzis"].label, "Subzi & Dal");
  assert.strictEqual(typeof CATEGORY_METADATA["Home-Style Sabzis"].renderIcon, "function");
  assert.strictEqual(CATEGORY_METADATA["Mini Meals"].label, "Mains");
  assert.strictEqual(typeof CATEGORY_METADATA["Mini Meals"].renderIcon, "function");

  const element = React.createElement(
    CartProvider,
    null,
    React.createElement(HomeScreen, {
      onNavigateToCart: () => {},
      onNavigateToTracking: () => {},
      onNavigateToHistory: () => {},
      onNavigateToAccount: () => {},
      onOpenAreaModal: () => {},
      onSelectCustomizableItem: () => {},
    })
  );

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Thali"), "Must render Thali category pill");
  assert.ok(html.includes("Roti &amp; Breads") || html.includes("Roti & Breads"), "Must render Roti & Breads pill");
  assert.ok(html.includes("Subzi &amp; Dal") || html.includes("Subzi & Dal"), "Must render Subzi & Dal pill");
  assert.ok(html.includes("Mains"), "Must render Mains pill");
});
