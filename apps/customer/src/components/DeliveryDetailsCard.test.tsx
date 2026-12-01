import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DeliveryDetailsCard, DeliveryDetailsCardProps, isPhone } from "./DeliveryDetailsCard";

const card = (over: Partial<DeliveryDetailsCardProps> = {}) =>
  renderToStaticMarkup(React.createElement(DeliveryDetailsCard, {
    phone: "9876543210", savedPhone: "9876543210", onPhone: () => {}, addressText: "Near Metro Pillar 42", onChangeAddress: () => {}, note: "Less spicy", onChangeNote: () => {}, ...over,
  }));

test("DeliveryDetailsCard: a saved phone is a row with Change; the place is words; the note counts", () => {
  const html = card();
  assert.ok(html.includes("The rider calls you on") && html.includes("9876543210"));
  assert.ok(!html.includes("Phone number · the rider calls you on it"), "no field for a saved phone");
  assert.ok(html.includes("Serving at") && html.includes("Near Metro Pillar 42"));
  assert.ok(html.includes("Note for the kitchen (optional)") && html.includes("e.g. less spicy, no onion") && html.includes("10 / 200"));
  assert.ok(!/\bkm\b/.test(html), "no km for the customer");
});

test("DeliveryDetailsCard: no saved phone, or a typed one, is the field", () => {
  for (const html of [card({ phone: "", savedPhone: null }), card({ phone: "98765", savedPhone: "9876543210" })]) {
    assert.ok(html.includes("Phone number · the rider calls you on it") && html.includes("10 digit number"));
    assert.ok(!html.includes("Done"), "no Done button, as on web");
  }
  assert.ok(card({ addressText: " " }).includes("Not set yet"));
});

test("isPhone: ten digits that start 6 to 9", () => {
  assert.ok(isPhone("9876543210"));
  for (const bad of ["", "1234567890", "98765", "+919876543210"]) assert.ok(!isPhone(bad), bad);
});
