// 7-S16: the later-slot card at checkout (QA's pick, 12 Dec: one line in minutes or hours, never a clock time, and one
// outline button; it never blocks Place order).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LaterSlotCard, laterLine } from "./LaterSlotCard";
import { BillView } from "../screens/BillScreen";

const slot = { from: "2026-12-11T14:00:00+05:30", to: "2026-12-11T14:30:00+05:30" };
const now = "2026-12-11T12:00:00+05:30";

test("the words: minutes under an hour and a half, else hours; never a clock time", () => {
  assert.equal(laterLine(slot, now), "The kitchen is busy right now. Get it freshly made in about 2 hours.");
  assert.equal(laterLine(slot, "2026-12-11T13:20:00+05:30"), "The kitchen is busy right now. Get it freshly made in about 40 minutes.");
  assert.equal(laterLine(slot, "2026-12-11T12:47:00+05:30"), "The kitchen is busy right now. Get it freshly made in about 1 hour.");
  assert.equal(laterLine(slot, "2026-12-11T13:58:00+05:30"), "The kitchen is busy right now. Get it freshly made in about 5 minutes.");
});

test("the card: the line and one outline button, no clock time, no number in the button", () => {
  const html = renderToStaticMarkup(<LaterSlotCard slot={slot} now={now} onLater={() => {}} />);
  assert.match(html, />The kitchen is busy right now\. Get it freshly made in about 2 hours\.</);
  assert.equal((html.match(/role="button"/g) ?? []).length, 1);
  assert.match(html, />Get it later</);
  assert.doesNotMatch(html, /\d:\d\d|pm|am\b/);
});

const bill = (later?: Parameters<typeof BillView>[0]["later"]) => renderToStaticMarkup(
  <BillView lines={[{ id: "1", name: "Veg Thali", quantity: 1, price: 120 }]} pricing={{ itemTotal: 120, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 0, tipAmount: 0, discountAmount: 0, grandTotal: 120 } as never}
    kitchenName="K" address="Flat 4" confirmed onChangePlace={() => {}} onConfirmPlace={() => {}} note="" onNote={() => {}} phone="" onPhone={() => {}}
    onApply={() => {}} onRemove={() => {}} door="cash" onDoor={() => {}} sending={false} error={null} onBack={() => {}} onPlace={() => {}} later={later} />);

test("the bill: left out or null, nothing changes; given, the card is at the end of the page and Place order stays as it was", () => {
  const before = bill();
  assert.equal(bill(null), before);
  const after = bill({ slot, now, onLater: () => {} });
  const card = renderToStaticMarkup(<LaterSlotCard slot={slot} now={now} onLater={() => {}} />);
  assert.ok(after.includes(card));
  assert.ok(after.indexOf(card) < after.indexOf("bill-foot-total"), "inside the page, above the foot");
  assert.equal(after.replace(card, ""), before, "nothing else moves, Place order is the same");
});
