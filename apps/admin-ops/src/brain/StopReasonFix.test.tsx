// A2-S21: the owner fixes a reason the rule could not sort, on a stopped order. The save is a prop: nothing saves live yet.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Order } from "@goserve/domain-models";
import { REASON_WORDS_PARAMS, stopLineOf, stopReasonsFor, type StopCode, type StopLine } from "@goserve/brain";
import { STOP_FIX_FAILED, StopReasonFix, stopFixRows } from "./StopReasonFix";
import { AdminOrders } from "../screens/AdminOrders";

const line = (extra: Partial<StopLine> = {}): StopLine => ({
  orderId: "o4", kitchenId: "k1", by: "kitchen", step: null, minutes: 3, code: "unknown", source: "none", side: "unclear",
  loss: null, words: "bhaiya aaj nahi bana payenge", ruleVersion: "reason_words@1", ...extra,
});
const noSave = async () => {};
const draw = (l: StopLine) => renderToStaticMarkup(<StopReasonFix line={l} onSave={noSave} />);

test("the words and the actor's rows show", () => {
  const html = draw(line());
  assert.ok(html.includes("bhaiya aaj nahi bana payenge"));
  const labels = stopReasonsFor("kitchen").map((r) => r.label);
  assert.equal(labels.length, 5);
  const at = labels.map((l) => html.indexOf(`>${l}<`));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at, "in list order, Other last");
  assert.equal((html.match(/role="radio"/g) ?? []).length, 5);
});

test("a pick saves as the owner's fix and shows no error", async () => {
  const saved: StopCode[] = [];
  const rows = stopFixRows(line(), async (c) => { saved.push(c); });
  assert.equal(await rows.find((r) => r.label === "Gas, power or staff problem")!.onPick(), null);
  assert.deepEqual(saved, ["kitchen_problem"]);
});

test("a failed save never throws and answers the line to show (rule 28)", async () => {
  assert.equal(await stopFixRows(line(), async () => { throw new Error("offline"); })[0].onPick(), STOP_FIX_FAILED);
  assert.doesNotMatch(draw(line()), /stop-fix-failed/, "no error line before a failed save");
});

test("a fix wins on the next read", () => {
  const facts = { orderId: "o4", kitchenId: "k1", placedAt: "2026-12-12T08:00:00Z", stoppedAt: "2026-12-12T08:05:00Z", cancelledBy: "rider", cancelActor: "rider", words: null, events: null };
  assert.equal(stopLineOf({ ...facts, picked: { code: "refused_at_door", by: "person" } }, REASON_WORDS_PARAMS).source, "picked");
  const fixed = stopLineOf({ ...facts, picked: { code: "not_at_home", by: "owner" } }, REASON_WORDS_PARAMS);
  assert.deepEqual([fixed.code, fixed.source], ["not_at_home", "owner"]);
  assert.equal(stopFixRows({ ...line({ by: "rider" }), code: fixed.code, source: fixed.source }, noSave).filter((r) => r.on).map((r) => r.code).join(), "not_at_home", "the fix shows picked");
  assert.equal(stopFixRows(line(), noSave).some((r) => r.on), false, "nothing picked before a fix");
});

test("the system has no rows", () => {
  const html = draw(line({ by: "system", code: "kitchen_no_answer", words: "Auto-cancelled: kitchen did not respond" }));
  assert.ok(html.includes("Auto-cancelled: kitchen did not respond"));
  assert.doesNotMatch(html, /role="radio"/);
  assert.doesNotMatch(draw(line({ by: null })), /role="radio"/, "nobody known: no rows");
});

test("no words: says so", () => {
  assert.ok(draw(line({ words: null })).includes("No words given"));
});

const order = (id: string, status: Order["status"]) => ({ id, displayId: `GS-${id}`, status, customerName: "Priya", customerPhone: "+91 98110 12345", createdAt: "2026-12-01T08:05:00",
  items: [{ id: "l1", menuItemId: "m1", name: "Thali", quantity: 2, price: 119, isVeg: true, totalItemPrice: 238 }],
  pricing: { itemTotal: 238, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 12, tipAmount: 0, discountAmount: 0, grandTotal: 250 },
  address: { houseNumber: "402", streetName: "Boring Road", pincode: "800001" }, paymentMethod: "cod" }) as unknown as Order;
const page = (id: string, stopFix?: { line: StopLine; onSave(code: StopCode): Promise<void> }) =>
  renderToStaticMarkup(<AdminOrders initialOrders={[order("o4", "cancelled"), order("o2", "preparing")]} openOrderId={id} stopFix={stopFix} />);

test("the order page: left out, nothing changes; given, the fix sits at the end of a cancelled order only", () => {
  const before = page("o4");
  assert.doesNotMatch(before, /bhaiya/);
  const after = page("o4", { line: line(), onSave: noSave });
  const part = draw(line());
  assert.ok(after.includes(part), "the part is drawn whole");
  assert.ok(after.indexOf(part) > after.indexOf(">Call<"), "under Call");
  assert.equal(after.replace(part, ""), before, "every other part is the same");
  assert.equal(page("o2", { line: line({ orderId: "o2" }), onSave: noSave }), page("o2"), "a live order has no fix");
  assert.equal(page("o4", { line: line({ orderId: "other" }), onSave: noSave }), before, "a line of another order is not drawn");
});

test("W13: no save given (the live save is off): the words show, no pick rows", () => {
  const html = renderToStaticMarkup(<StopReasonFix line={line()} />);
  assert.ok(html.includes("bhaiya aaj nahi bana payenge"));
  assert.equal((html.match(/role="radio"/g) ?? []).length, 0);
});
