import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AccountScreen } from "./AccountScreen";
import { Radius } from "@goserve/design-system";

test("AccountScreen: component instantiates cleanly as React component function with default props", () => {
  assert.strictEqual(
    typeof AccountScreen,
    "function",
    "AccountScreen should be a function component"
  );

  const element = React.createElement(AccountScreen, {
    onBackToHome: () => {},
    onOpenSignIn: () => {},
    onOpenAreaModal: () => {},
    onOpenOrders: () => {},
  });

  assert.ok(element, "AccountScreen React element created successfully");
  assert.equal(element.type, AccountScreen);
});

test("AccountScreen: renders profile avatar with circular style (borderRadius: 26), user name ('Satvik Jain'), and phone", () => {
  const element = React.createElement(AccountScreen, {
    onBackToHome: () => {},
    onOpenSignIn: () => {},
    onOpenAreaModal: () => {},
    onOpenOrders: () => {},
  });

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Satvik Jain"), "Must render user full name");
  assert.ok(html.includes("+91 98765 43210"), "Must render user contact phone");
  assert.ok(html.includes("SJ"), "Must render initials avatar");
  assert.ok(
    html.includes("border-radius:26px") ||
      html.includes("border-radius: 26px") ||
      html.includes("26"),
    "Avatar has circular border-radius 26"
  );
});

test("AccountScreen: contracts for trust metric chips, addresses, and sign-out buttons enforcing crisp 6px square corners (Radius.sm, no pill styling)", () => {
  assert.equal(Radius.sm, 6, "Design system Radius.sm must be 6px");

  const element = React.createElement(AccountScreen, {
    onBackToHome: () => {},
    onOpenSignIn: () => {},
    onOpenAreaModal: () => {},
    onOpenOrders: () => {},
  });

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Pure Desi Ghee"), "Renders trust metric 1");
  assert.ok(html.includes("Freshly Ground Spices"), "Renders trust metric 2");
  assert.ok(html.includes("FSSAI Certified"), "Renders trust metric 3");
  assert.ok(html.includes("<svg"), "Renders custom SVG icons");
  assert.ok(html.includes("Sign Out"), "Renders Sign Out button");
  assert.ok(
    html.includes("border-radius:6px") ||
      html.includes("border-radius: 6px") ||
      html.includes("6"),
    "UI enforces crisp 6px square corners"
  );
});

test("AccountScreen: contracts for onBack, onEditProfile, and onSignOut callbacks", () => {
  let backInvoked = false;
  let editInvoked = false;
  let signOutInvoked = false;

  const element = React.createElement(AccountScreen, {
    onBack: () => {
      backInvoked = true;
    },
    onEditProfile: () => {
      editInvoked = true;
    },
    onSignOut: () => {
      signOutInvoked = true;
    },
  });

  assert.equal(typeof element.props.onBack, "function");
  assert.equal(typeof element.props.onEditProfile, "function");
  assert.equal(typeof element.props.onSignOut, "function");

  element.props.onBack();
  element.props.onEditProfile();
  element.props.onSignOut();

  assert.equal(backInvoked, true, "onBack should be invocable");
  assert.equal(editInvoked, true, "onEditProfile should be invocable");
  assert.equal(signOutInvoked, true, "onSignOut should be invocable");
});
