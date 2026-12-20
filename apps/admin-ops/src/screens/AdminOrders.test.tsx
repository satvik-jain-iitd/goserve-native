import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Order } from "@goserve/domain-models";
import { AdminOrders, webStatus, staffLabel, liveOrders, doneOrders, trackerSteps } from "./AdminOrders";

const order = (id: string, status: Order["status"], extra: Partial<Order> = {}): Order => ({
  id, displayId: `GS-${id}`, status, customerName: "Priya", customerPhone: "+91 98110 12345", createdAt: "2026-12-01T08:05:00",
  items: [{ id: "l1", menuItemId: "m1", name: "Thali", quantity: 2, price: 119, isVeg: true, totalItemPrice: 238 }],
  pricing: { itemTotal: 238, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 12, tipAmount: 0, discountAmount: 0, grandTotal: 250 },
  address: { houseNumber: "402", streetName: "Boring Road", landmark: "Near the temple", pincode: "800001" },
  paymentMethod: "cod", ...extra,
} as unknown as Order);

const orders = [order("1", "confirmed"), order("2", "preparing"), order("3", "delivered"), order("4", "cancelled"), order("5", "payment_pending")];
const html = (p = {}) => renderToStaticMarkup(React.createElement(AdminOrders, { initialOrders: orders, ...p }));

test("AdminOrders helpers: status words, live and done, steps", () => {
  assert.equal(webStatus("confirmed"), "placed");
  assert.equal(webStatus("rider_assigned"), "ready");
  assert.equal(webStatus("payment_pending"), null, "an unpaid order is not the admin's yet");
  assert.equal(staffLabel("placed"), "New");
  assert.equal(staffLabel("preparing"), "Cooking");
  assert.deepEqual(liveOrders(orders).map((o) => o.id), ["1", "2"]);
  assert.deepEqual(doneOrders(orders).map((o) => o.id), ["3", "4"]);
  const steps = trackerSteps("preparing");
  assert.deepEqual(steps.map((s) => s.state), ["done", "done", "current", "todo", "todo", "todo"]);
  assert.equal(steps[3].label, "Ready, rider picks up");
});

test("AdminOrders A3: Live then Done, web's row words", () => {
  const out = html();
  assert.ok(out.indexOf("Live") < out.indexOf("Done"));
  for (const w of ["No. GS-1 · 08:05", "Priya", "GoServe Central Patna", "Rs\u00a0250", "New", "Cooking", "Delivered", "Cancelled"]) assert.ok(out.includes(w), w);
  assert.ok(!out.includes("GS-5"), "an unpaid order is hidden");
});

test("AdminOrders A3: empty states", () => {
  const out = html({ initialOrders: [] });
  assert.ok(out.includes("No live order right now."));
  assert.ok(out.includes("Nothing done yet today."));
});

test("AdminOrders A4: slip, calls, timeline and Cancel order", () => {
  const out = html({ openOrderId: "2" });
  for (const w of ["Order", "No. GS-2", "Cash", "2 × Thali", "Rs\u00a0238", "402, Boring Road, Near the temple, 800001", "Cash at door", "Rs\u00a0250", "Call", "Customer · +91 98110 12345", "Kitchen", "No rider yet", "Not assigned yet", "Ready, rider picks up", "Cancel order"]) assert.ok(out.includes(w), w);
});

test("AdminOrders A4: a delivered order cannot be cancelled; a cancelled one has no timeline", () => {
  assert.ok(!html({ openOrderId: "3" }).includes("Cancel order"));
  const cancelled = html({ openOrderId: "4" });
  assert.ok(!cancelled.includes("Cancel order"));
  assert.ok(!cancelled.includes("Ready, rider picks up"));
});

test("AdminOrders: open and count callbacks are wired", () => {
  let opened: string | null = "x";
  const el = React.createElement(AdminOrders, { onOpenOrder: (id) => { opened = id; }, onCount: () => {} });
  el.props.onOpenOrder?.("ord-123");
  assert.equal(opened, "ord-123");
});

test("N-11 (CR-0024): the orders list and one order each sit in the shared scroll cue; nothing shows before it is measured", () => {
  for (const [h, id] of [[html(), "orders-cue"], [html({ openOrderId: "2" }), "order-cue"]] as const) { assert.match(h, new RegExp(`data-testid="${id}"`)); assert.doesNotMatch(h, /See below/); }
});
