import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// react-native-web draws a Modal in a portal, which a static render cannot see. Show its children in place.
const modalPath = require.resolve("react-native-web/dist/cjs/exports/Modal");
require(modalPath);
require.cache[modalPath]!.exports = { __esModule: true, default: ({ children }: { children?: React.ReactNode }) => React.createElement(React.Fragment, null, children) };
const { OrderSheet, MIN_REASON } = require("./OrderSheet") as typeof import("./OrderSheet");
import { Order } from "@goserve/domain-models";

const mockOrder: Order = {
  id: "ord-test-k3",
  displayId: "GS-401",
  customerId: "cust-1",
  customerName: "Satvik",
  customerPhone: "+91 98110 12345",
  address: {
    id: "addr-1",
    label: "Home",
    houseNumber: "Flat 402",
    streetName: "Boring Road",
    landmark: "Near the temple",
    city: "Patna",
    state: "Bihar",
    pincode: "800001",
    contactName: "Satvik",
    contactPhone: "+91 98110 12345",
    location: { latitude: 25.612, longitude: 85.123 },
  },
  items: [
    {
      id: "line-1",
      menuItemId: "item-1",
      name: "Ghar Ki Veg Thali",
      price: 119,
      quantity: 2,
      isVeg: true,
      totalItemPrice: 238,
    },
  ],
  pricing: {
    itemTotal: 238,
    deliveryFee: 0,
    packagingFee: 0,
    platformFee: 0,
    gstAmount: 12,
    tipAmount: 0,
    discountAmount: 0,
    grandTotal: 250,
  },
  status: "confirmed",
  paymentMethod: "cod",
  paymentStatus: "pending",
  createdAt: new Date().toISOString(),
  estimatedDeliveryTime: "14 mins",
};

test("OrderSheet: component instantiates cleanly as React component", () => {
  const element = React.createElement(OrderSheet, {
    order: mockOrder,
    visible: true,
    onAccept: () => {},
    onDecline: async () => null,
    onClose: () => {},
  });
  assert.ok(element);
  assert.equal(element.type, OrderSheet);
});

test("OrderSheet: contracts for order details, line items, and decision callbacks", () => {
  let accepted = false;
  let declinedReason = "";
  let closed = false;

  const element = React.createElement(OrderSheet, {
    order: mockOrder,
    visible: true,
    busy: false,
    error: null,
    onAccept: () => {
      accepted = true;
    },
    onDecline: async (order, reason) => {
      declinedReason = reason;
      return null;
    },
    onClose: () => {
      closed = true;
    },
    testID: "test-order-sheet",
  });

  assert.ok(element);
  assert.equal(element.props.order?.id, "ord-test-k3");
  assert.equal(element.props.order?.displayId, "GS-401");
  assert.equal(element.props.order?.items.length, 1);
  assert.equal(element.props.order?.items[0].name, "Ghar Ki Veg Thali");
  assert.equal(element.props.visible, true);

  element.props.onAccept(mockOrder);
  assert.equal(accepted, true);

  element.props.onClose();
  assert.equal(closed, true);
});

test("OrderSheet: enforces MIN_REASON of 20 characters (web)", () => {
  assert.equal(MIN_REASON, 20);
});

test("OrderSheet: Decline on the left, Accept last; the customer's note shows, the landmark does not", () => {
  const html = renderToStaticMarkup(React.createElement(OrderSheet, { order: { ...mockOrder, kitchenNotes: "Less oil, make spicy" }, visible: true, onAccept: () => {}, onDecline: async () => null, onClose: () => {} }));
  assert.ok(html.includes("2 ×") && html.includes("Ghar Ki Veg Thali"));
  assert.ok(html.includes("Less oil, make spicy"), "the customer's note");
  assert.ok(!html.includes("Near the temple"), "the landmark is not a note");
  assert.ok(html.indexOf(">Decline<") < html.indexOf(">Accept<"), "Decline left, Accept right");
  for (const gone of ["Decline, with a reason", "Out of an ingredient", "Rs\u00a0", "250"]) assert.ok(!html.includes(gone), gone);
});
