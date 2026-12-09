import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PaperBillDocket, PaperBillDocketProps } from "./PaperBillDocket";

const slip = (over: Partial<PaperBillDocketProps> = {}) =>
  renderToStaticMarkup(React.createElement(PaperBillDocket, {
    kitchenName: "GoServe Test Kitchen", pin: "110092", items: [{ id: "1", name: "Shahi Paneer Thali", quantity: 2, price: 150 }, { id: "2", name: "Ghee Roti", quantity: 1, price: 20 }],
    deliveryFee: 0, packagingFee: 15, total: 335, onBack: () => {}, ...over,
  }));

test("PaperBillDocket: torn top, kitchen · pin, lines without the rupee sign, To pay with it", () => {
  const html = slip();
  assert.ok(html.includes('viewBox="0 0 350 10"'), "TornTop");
  assert.equal(html.split('viewBox="0 0 350 10"').length, 2, "torn at the top only");
  assert.ok(html.includes("GoServe Test Kitchen · 110092"));
  assert.ok(html.includes("2 × Shahi Paneer Thali") && html.includes("1 × Ghee Roti"), "the quantity on every row");
  assert.ok(html.includes(">300<") && !html.includes("Rs\u00a0300"), "a row has no unit");
  assert.ok(html.includes("Delivery") && html.includes("Free") && html.includes("Packaging"));
  assert.ok(html.includes("To pay") && html.includes("Rs\u00a0335") && html.includes("+ Add more"));
  assert.ok(!html.includes("Item total") && !html.includes("Taxes"), "no rows web does not have");
});

test("PaperBillDocket: a fee, a tax and a discount with its code", () => {
  const html = slip({ deliveryFee: 30, taxAmount: 16, discount: 50, couponCode: "WELCOME50" });
  assert.ok(html.includes(">30<") && html.includes("Tax") && html.includes("Discount · WELCOME50") && html.includes("−50"));
});

test("PaperBillDocket: an empty bill says so on the slip", () => {
  const html = slip({ items: [], total: 0 });
  assert.ok(html.includes("Nothing on it yet") && html.includes("Add a dish from the menu.") && html.includes("See the menu"));
  assert.ok(!html.includes("Add more") && !html.includes("Delivery"));
});
