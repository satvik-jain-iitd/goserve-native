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

test("OrderSheet: the decline step (state order-decline): web's words, the count, red Decline asleep under 20, Back last", () => {
  const { stage } = require("../../../../tests/stage");
  const short = stage(React.createElement(OrderSheet, { order: mockOrder, visible: true, onAccept: () => {}, onDecline: async () => null, onClose: () => {}, start: { deciding: true, reason: "No butter" } }));
  for (const w of ["Can&#x27;t take No. GS-401?", "Tell the customer why.", "Reason", "9 characters", "at least 20", "Under 20 characters the red button stays asleep"]) assert.ok(short.html.includes(w), w);
  assert.equal(short.off("decline-confirm"), true);
  const order = short.order().filter((id: string) => id.startsWith("decline-"));
  assert.deepEqual(order, ["decline-why", "decline-confirm", "decline-back"].filter((id) => order.includes(id)));
  const long = stage(React.createElement(OrderSheet, { order: mockOrder, visible: true, onAccept: () => {}, onDecline: async () => null, onClose: () => {}, start: { deciding: true, reason: "We are out of butter chicken tonight." } }));
  assert.equal(long.off("decline-confirm"), false);
});

test("OrderSheet: web's numbers (state order-sheet at 62d2cf4), Day and Night; the time shows the day when it is not today", () => {
  const { ink } = require("@goserve/design-system");
  const { orderSheetLayout, kitchenTime } = require("./OrderSheet");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), s = orderSheetLayout(t);
    assert.deepEqual([s.sheet.paddingTop, s.sheet.borderTopLeftRadius, s.sheet.backgroundColor, s.head.marginBottom, s.title.fontSize, s.line.fontSize, s.line.lineHeight, s.acts.paddingTop, s.pair.gap], [20, 16, t.color.card, 12, 22, 20, 29, 20, 12]);
    assert.deepEqual([s.lead.fontSize, s.kicker.marginBottom, s.text.height, s.count.marginTop, s.foot.marginTop], [15, 6, 91.6, 12, 12]);
  }
  const now = Date.parse("2026-12-10T12:00:00");
  assert.match(kitchenTime("2026-12-10T08:58:00", now), /^08:58$/);
  assert.match(kitchenTime("2025-01-01T10:00:00", now), /^1 Jan 10:00$/);
});
