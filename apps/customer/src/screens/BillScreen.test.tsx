import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { calculateCartPricing } from "@goserve/validation";
import { BillScreen, BillView, BillViewProps } from "./BillScreen";
import { CartProvider } from "../state/CartContext";

const items = [{ id: "c1", menuItemId: "m1", name: "Rajma Chawal Bowl", price: 139, quantity: 2, isVeg: true, totalItemPrice: 278 }];
const noop = () => {};
const view = (over: Partial<BillViewProps> = {}) =>
  renderToStaticMarkup(
    React.createElement(BillView, {
      lines: items, pricing: calculateCartPricing(items, 0, "WELCOME50"), kitchenName: "GoServe Central Patna", pin: "800001",
      address: "Flat 302, Boring Road", confirmed: true, onChangePlace: noop, onConfirmPlace: noop, note: "", onNote: noop,
      phone: "9876543210", savedPhone: "9876543210", onPhone: noop, codeError: null, onApply: noop, onRemove: noop,
      door: "cash", onDoor: noop, sending: false, error: null, onBack: noop, onPlace: noop, ...over,
    })
  );
const before = (html: string, a: string, b: string) => html.indexOf(a) > -1 && html.indexOf(a) < html.indexOf(b);

test("BillScreen: an empty cart shows the web empty slip, and no form and no bar", () => {
  const html = renderToStaticMarkup(React.createElement(CartProvider, null, React.createElement(BillScreen, { onBack: noop, onOrderPlaced: noop })));
  for (const w of ["Your bill", "Nothing on it yet", "Add a dish from the menu.", "See the menu", "To pay"]) assert.ok(html.includes(w), w);
  for (const w of ["Place order", "Serving at", "How you pay", "Add more", "Your plate is empty"]) assert.ok(!html.includes(w), `no "${w}"`);
});

test("BillView: the web words, in the web order", () => {
  const html = view();
  const order = ["Your bill", "GoServe Central Patna · 800001", "2 × Rajma Chawal Bowl", "Delivery", "Packaging", "Discount · WELCOME50", "To pay", "+ Add more",
    "Offers", "Have a code?", "The rider calls you on", "Serving at", "Note for the kitchen (optional)", "How you pay · nothing is charged now",
    "Cash at the door", "UPI at the door", "To pay at the door", "Place order ›"];
  order.forEach((w, i) => { assert.ok(html.includes(w), w); if (i) assert.ok(before(html, order[i - 1], w), `"${order[i - 1]}" before "${w}"`); });
});

test("BillView: owner rules win over web", () => {
  const html = view();
  assert.ok(!/\bkm\b/.test(html), "no km for the customer");
  assert.ok(!html.includes("14 mins") && !/\d{1,2}:\d{2}/.test(html), "no made-up promise, no clock time");
  const bar = html.slice(html.indexOf('data-testid="bill-place"')).replace(/^[^>]*>/, "").replace(/<[^>]*>/g, ""); // the text inside the button, the last thing on the screen
  assert.equal(bar, "Place order ›", "the button says only the action, no number");
  assert.ok(html.includes('data-testid="bill-foot-total"'), "the total sits near the button");
});

test("BillView: the bar says what is missing, phone first, then the map", () => {
  assert.ok(view({ phone: "", savedPhone: null }).includes("Add your phone number ›"));
  const bad = view({ phone: "12345", savedPhone: null });
  assert.ok(bad.includes("Check your phone number ›") && bad.includes("Phone number · the rider calls you on it"));
  assert.ok(view({ phone: "", savedPhone: null, confirmed: false }).includes("Add your phone number ›"), "phone before the map");
  assert.ok(view({ confirmed: false }).includes("Confirm on the map ›"));
  assert.ok(view({ sending: true }).includes("Placing…"));
});

test("BillView: a refused code and a failed order are told on the screen", () => {
  assert.ok(view({ codeError: "That code is not valid." }).includes("That code is not valid."));
  assert.ok(view({ error: "We could not place your order. Nothing was charged. Try again in a minute." }).includes("Nothing was charged"));
  const none = view({ pricing: calculateCartPricing(items, 0) });
  assert.ok(!none.includes("Remove") && !none.includes("Discount"), "no code, no discount row");
});

test("BillView: what is counted is listed", () => {
  const p = calculateCartPricing(items, 0, "WELCOME50");
  assert.equal(p.itemTotal + p.deliveryFee + p.packagingFee + p.platformFee + Math.round(p.gstAmount) - p.discountAmount, p.grandTotal);
  const html = view();
  if (p.platformFee > 0) assert.ok(html.includes("Platform fee"));
  if (p.gstAmount > 0) assert.ok(html.includes("Tax"));
});
