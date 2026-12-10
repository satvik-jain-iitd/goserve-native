import { test } from "node:test";
import assert from "node:assert/strict";
import { SEAT_NOT_SAVED, seatSavedMessage, seatSheetOf, seatTurnOff, seatTurnOn } from "./seatSheet";
import type { Seat, SeatGate } from "@goserve/brain";

const seat = (mode: Seat["mode"]): Seat => ({ kind: "ready_time", kitchenId: "k1", mode, adviser: mode === "off" ? null : "fake-nearest@1", dailyCap: 500, by: "admin-1", at: "2026-12-12T10:00:00+05:30" });
const passed: SeatGate = { pass: true, why: [] };
const failed: SeatGate = { pass: false, why: ["Only 120 judged decisions. It needs 200."] };

test("a failed gate shows its reasons in full and no turn-on", () => {
  assert.deepEqual(seatSheetOf(failed, seat("shadow")), { reasons: ["Only 120 judged decisions. It needs 200."], showTurnOn: false, showTurnOff: true });
  assert.deepEqual(seatSheetOf(passed, seat("shadow")), { reasons: [], showTurnOn: true, showTurnOff: true });
  assert.equal(seatSheetOf(passed, seat("off")).showTurnOff, false);
});

test("a passed gate with a note gives one decide change", () => {
  assert.deepEqual(seatTurnOn(passed, "Owner said yes on 26 Dec"), { mode: "decide", yesNote: "Owner said yes on 26 Dec" });
  assert.deepEqual(seatTurnOn(failed, "Owner said yes on 26 Dec"), { message: "Only 120 judged decisions. It needs 200." });
});

test("a blank note sends nothing", () => {
  assert.deepEqual(seatTurnOn(passed, "   "), { message: "Write the owner's yes first." });
  assert.deepEqual(seatTurnOn(passed, ""), { message: "Write the owner's yes first." });
});

test("turn-off needs no check", () => {
  assert.deepEqual(seatTurnOff(seat("decide")), { mode: "off" });
  assert.deepEqual(seatTurnOff(seat("shadow")), { mode: "off" });
  assert.equal(seatTurnOff(seat("off")), null);
});

test("a failed save says so", () => {
  assert.equal(seatSavedMessage(null), SEAT_NOT_SAVED);
  assert.equal(seatSavedMessage({ ok: false }), SEAT_NOT_SAVED);
  assert.equal(seatSavedMessage({ ok: true }), null);
  assert.equal(SEAT_NOT_SAVED, "Not saved. The seat did not change.");
});
