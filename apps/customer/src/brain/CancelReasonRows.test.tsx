// A2-S18: say why with one tap. QA's pick (12 Dec): ONE ask on the cancelled order that can be skipped, not rows before
// the red button. Four rows; a tap on one saves it. Other asks for words first.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { stopReasonsFor } from "@goserve/brain";
import { CancelReasonRows, saveCancelReason } from "./CancelReasonRows";
import { PlacedScreen } from "../screens/PlacedScreen";

// RN web does not print a radio's checked state; InkRadio draws its 12 px dot only when on.
const dots = (html: string) => (html.match(/width:12px;height:12px/g) ?? []).length;
const draw = (value: Parameters<typeof CancelReasonRows>[0]["value"], extra: Partial<Parameters<typeof CancelReasonRows>[0]> = {}) =>
  renderToStaticMarkup(<CancelReasonRows value={value} words="" onPick={() => {}} onWords={() => {}} onSend={() => {}} {...extra} />);

test("four rows, Other last, none picked", () => {
  const html = draw(null);
  const labels = stopReasonsFor("customer").map((r) => r.label);
  assert.deepEqual(labels, ["Ordered by mistake", "It is taking too long", "Changed my mind", "Other"]);
  const at = labels.map((l) => html.indexOf(`>${l}<`));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  assert.equal((html.match(/role="radio"/g) ?? []).length, 4);
  assert.equal(dots(html), 0);
  assert.doesNotMatch(html, /Say why/);
});

test("Other opens the words box; the box goes with any other pick", () => {
  const html = draw("other");
  assert.match(html, /Say why/);
  assert.match(html, /maxlength="200"/i);
  assert.equal(dots(html), 1);
  assert.doesNotMatch(draw("too_slow"), /Say why/);
});

test("saved: the head says so", () => {
  assert.match(draw("too_slow", { saved: true }), />Saved ✓</);
  assert.doesNotMatch(draw("too_slow"), /Saved/);
});

test("the save: a pick saves once; Other with empty words saves nothing; a failed save is quiet", async () => {
  const calls: unknown[][] = [];
  const save = async (...a: unknown[]) => { calls.push(a); return true as const; };
  assert.equal(await saveCancelReason("o-1", "too_slow", "", save), true);
  assert.deepEqual(calls, [["o-1", "customer", "too_slow", null]]);
  assert.equal(await saveCancelReason("o-1", "other", "   ", save), false);
  assert.equal(calls.length, 1, "an empty box saves nothing");
  assert.equal(await saveCancelReason("o-1", "other", " cold food ", save), true);
  assert.deepEqual(calls[1], ["o-1", "customer", "other", "cold food"]);
  for (const bad of [async () => null, async () => ({ refused: "no" }), async () => { throw new Error("x"); }]) {
    assert.equal(await saveCancelReason("o-1", "changed_mind", "", bad as never), false);
  }
});

const order = (extra: object = {}) => ({
  id: "o-1", displayId: "0f0f", status: "cancelled", cancelledBy: "customer", createdAt: "2026-12-11T06:00:00Z",
  items: [{ id: "i1", menuItemId: "m1", name: "Veg Thali", quantity: 1, price: 120, isVeg: true, totalItemPrice: 120 }],
  pricing: { itemTotal: 120, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 0, tipAmount: 0, discountAmount: 0, grandTotal: 120 },
  paymentMethod: "cod", ...extra,
}) as never;

test("the order page: left out, nothing changes; given, the ask sits at the end of the customer's own cancelled order only", () => {
  const before = renderToStaticMarkup(<PlacedScreen order={order()} />);
  const after = renderToStaticMarkup(<PlacedScreen order={order()} askWhy={{}} />);
  const ask = draw(null);
  assert.ok(after.includes(ask), "the ask is drawn whole");
  assert.equal(after.replace(ask, ""), before, "every other part is the same");
  const declined = order({ cancelledBy: "kitchen", cancellationReason: "Out of rice" });
  assert.equal(renderToStaticMarkup(<PlacedScreen order={declined} askWhy={{}} />), renderToStaticMarkup(<PlacedScreen order={declined} />), "a declined order has no ask");
});
