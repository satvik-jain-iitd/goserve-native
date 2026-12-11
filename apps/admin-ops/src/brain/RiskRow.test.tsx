// A6-S14: the shadow risk level on the Ops order ticket. Watch only: no button, it never blocks.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Order } from "@goserve/domain-models";
import type { RiskChose } from "@goserve/brain";
import { RiskRow, RISK_REASON_WORDS } from "./RiskRow";
import { AdminOrders } from "../screens/AdminOrders";

const draw = (chose: RiskChose | null) => renderToStaticMarkup(<RiskRow chose={chose} />);

test("a check shows", () => {
  const html = draw({ level: "check", reasons: ["big_first_bill"] });
  assert.ok(html.includes(">Risk check (watch only): big first bill<"), html);
  assert.doesNotMatch(html, /role="button"/, "watch only: nothing to press");
});

test("high with two reasons reads both, in order", () => {
  assert.ok(draw({ level: "high", reasons: ["refused_before", "many_orders_fast"] }).includes(">Risk high (watch only): refused before, many orders fast<"));
});

test("low shows nothing", () => {
  assert.equal(draw({ level: "low", reasons: [] }), "");
});

test("no signals shows nothing", () => {
  assert.equal(draw(null), "");
});

test("every reason has words", () => {
  for (const r of ["refused_before", "money_not_paid_before", "big_first_bill", "many_orders_fast", "late_first_order"] as const) assert.ok(RISK_REASON_WORDS[r], r);
});

const order = { id: "o1", displayId: "GS-o1", status: "preparing", customerName: "Priya", customerPhone: "+91 98110 12345", createdAt: "2026-12-01T08:05:00",
  items: [{ id: "l1", menuItemId: "m1", name: "Thali", quantity: 2, price: 119, isVeg: true, totalItemPrice: 238 }],
  pricing: { itemTotal: 238, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 12, tipAmount: 0, discountAmount: 0, grandTotal: 250 },
  address: { houseNumber: "402", streetName: "Boring Road", pincode: "800001" }, paymentMethod: "cod" } as unknown as Order;
const ticket = (risk?: RiskChose | null) => renderToStaticMarkup(<AdminOrders initialOrders={[order]} openOrderId="o1" risk={risk} />);

test("the ticket: left out, null or low, nothing changes; a check sits under the bill and nothing else moves", () => {
  const before = ticket();
  assert.doesNotMatch(before, /Risk/);
  assert.equal(ticket(null), before);
  assert.equal(ticket({ level: "low", reasons: [] }), before);
  const chose: RiskChose = { level: "check", reasons: ["big_first_bill"] };
  const after = ticket(chose);
  const row = draw(chose);
  assert.ok(after.includes(row), "the row is drawn whole");
  assert.ok(after.indexOf(row) > after.indexOf("Cash at door") && after.indexOf(row) < after.indexOf(">Call<"), "under the bill, above Call");
  assert.equal(after.replace(row, ""), before, "every other part is the same");
});
