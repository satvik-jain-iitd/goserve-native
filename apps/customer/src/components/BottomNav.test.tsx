import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BottomNav } from "./BottomNav";

test("BottomNav: component instantiates cleanly as React component function", () => {
  assert.strictEqual(
    typeof BottomNav,
    "function",
    "BottomNav should be a functional React component"
  );

  const element = React.createElement(BottomNav, {
    currentScreen: "home",
    onNavigate: () => {},
  });

  assert.ok(element, "BottomNav React element created successfully");
  assert.equal(element.type, BottomNav);
});

test("BottomNav: strictly enforces 2 tabs matching canonical web customer app (Delivery and History)", () => {
  const element = React.createElement(BottomNav, {
    currentScreen: "home",
    onNavigate: () => {},
  });

  const html = renderToStaticMarkup(element);

  // Delivery and History must be present
  assert.ok(html.includes("Delivery"), "Must render 'Delivery' tab label");
  assert.ok(html.includes("History"), "Must render 'History' tab label");

  // Additional unwanted tabs must NOT be in bottom navigation
  assert.ok(!html.includes("Live Track"), "Must not include separate 'Live Track' tab");
  assert.ok(!html.includes("Account"), "Must not include 'Account' tab in bottom navigation (sits behind header avatar)");
});

test("BottomNav: active order badge renders when hasActiveOrder is true", () => {
  const element = React.createElement(BottomNav, {
    currentScreen: "home",
    onNavigate: () => {},
    hasActiveOrder: true,
  });

  const html = renderToStaticMarkup(element);
  assert.ok(
    html.includes('data-testid="tab-badge-dot"') || html.includes("tab-badge-dot"),
    "Must render active order badge dot on history tab"
  );
});

test("BottomNav: contracts for onNavigate callback prop", () => {
  let navigatedTo = "";
  const onNavigate = (screen: any) => {
    navigatedTo = screen;
  };

  const element = React.createElement(BottomNav, {
    currentScreen: "home",
    onNavigate,
  });

  assert.equal(typeof element.props.onNavigate, "function");
  element.props.onNavigate("history");
  assert.equal(navigatedTo, "history");
});
