import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PaperBillDocket, BillLineItem } from "./PaperBillDocket";

const sampleItems: BillLineItem[] = [
  { id: "1", name: "Shahi Paneer Thali", quantity: 2, price: 180, isVeg: true },
  { id: "2", name: "Tawa Roti", quantity: 4, price: 15, isVeg: true },
];

test("PaperBillDocket: component instantiates cleanly as React component", () => {
  const element = React.createElement(PaperBillDocket, {
    items: sampleItems,
    itemTotal: 420,
    deliveryFee: 0,
    packagingFee: 15,
    taxAmount: 21,
    total: 456,
  });
  assert.ok(element);
  assert.equal(element.type, PaperBillDocket);
});

test("PaperBillDocket: renders TornTop, kitchen name, items and FREE delivery", () => {
  const html = renderToStaticMarkup(
    React.createElement(PaperBillDocket, {
      kitchenName: "GoServe Test Kitchen",
      pin: "110092",
      items: sampleItems,
      itemTotal: 420,
      deliveryFee: 0,
      packagingFee: 15,
      taxAmount: 21,
      total: 456,
    })
  );
  assert.ok(html.includes("viewBox=\"0 0 350 10\""), "Must contain TornTop SVG");
  assert.ok(html.includes("GoServe Test Kitchen"), "Must render kitchen name");
  assert.ok(html.includes("110092"), "Must render pin code");
  assert.ok(html.includes("Shahi Paneer Thali"), "Must render line item name");
  assert.ok(html.includes("2 ×"), "Must render item quantity prefix");
  assert.ok(html.includes("FREE"), "Delivery fee 0 must display as FREE");
  assert.ok(html.includes("Packaging charge"), "Must render packaging charge row");
  assert.ok(html.includes("Total"), "Must render total label");
});

test("PaperBillDocket: renders discount row when discount is greater than 0", () => {
  const html = renderToStaticMarkup(
    React.createElement(PaperBillDocket, {
      items: sampleItems,
      itemTotal: 420,
      deliveryFee: 25,
      discount: 50,
      total: 410,
    })
  );
  assert.ok(html.includes("Discount"), "Must render discount label");
  assert.ok(html.includes("-₹50"), "Must render formatted discount value");
});
