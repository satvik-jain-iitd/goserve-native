// F4-S22: the turn-on and turn-off sheet. QA's pick (owner delegated, 12 Dec): Turn off and Turn on side by side, half
// width each, Turn on (main) on the right.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import type { Seat, SeatGate } from "@goserve/brain";
import { stage } from "../../../../tests/stage";
import { SeatSheet, seatPress, type SeatSave } from "./SeatOnOffSheet";
import { AdminDecisions } from "../screens/AdminDecisions";

const seat = (mode: Seat["mode"]): Seat => ({ kind: "ready_time", kitchenId: "k1", mode, adviser: mode === "off" ? null : "fake-nearest", dailyCap: 500, by: "admin-1", at: "2026-12-12T10:00:00+05:30" });
const passed: SeatGate = { pass: true, why: [] };
const failed: SeatGate = { pass: false, why: ["Only 120 judged decisions. It needs 200."] };
const spy = (answer: { ok: boolean } | null = { ok: true }) => {
  const sent: SeatSave[] = [];
  return { sent, onSave: async (s: SeatSave) => { sent.push(s); return answer; } };
};
const tick = () => new Promise((r) => setTimeout(r, 0));

test("a failed gate shows its reason and no turn-on", () => {
  const { html, order } = stage(<SeatSheet seat={seat("shadow")} gate={failed} onSave={spy().onSave} />);
  assert.match(html, />Only 120 judged decisions\. It needs 200\.</);
  assert.ok(!order().includes("seat-turn-on"));
  assert.ok(order().includes("seat-turn-off"));
  assert.match(html, />Ready time</);
});

test("turn-on sends one decide save with the note", async () => {
  const s = spy();
  const st = stage(<SeatSheet seat={seat("shadow")} gate={passed} onSave={s.onSave} start={{ note: "Owner said yes on 26 Dec" }} />);
  assert.deepEqual(st.order().slice(-2), ["seat-turn-off", "seat-turn-on"], "turn-off left, turn-on (main) right");
  st.press("seat-turn-on");
  await tick();
  assert.equal(s.sent.length, 1);
  assert.equal(s.sent[0].mode, "decide");
  assert.equal(s.sent[0].yesNote, "Owner said yes on 26 Dec");
  assert.deepEqual([s.sent[0].kitchenId, s.sent[0].kind, s.sent[0].adviser], ["k1", "ready_time", "fake-nearest"]);
});

test("a blank note sends nothing", async () => {
  const s = spy();
  stage(<SeatSheet seat={seat("shadow")} gate={passed} onSave={s.onSave} />).press("seat-turn-on");
  await tick();
  assert.equal(s.sent.length, 0);
  assert.equal(await seatPress("on", seat("shadow"), passed, "  ", s.onSave), "Write the owner's yes first.");
  assert.equal(s.sent.length, 0);
  assert.match(stage(<SeatSheet seat={seat("shadow")} gate={passed} onSave={s.onSave} start={{ said: "Write the owner's yes first." }} />).html, />Write the owner&#x27;s yes first\.</);
});

test("turn-off sends one off save with no question", async () => {
  for (const mode of ["decide", "shadow"] as const) {
    const s = spy();
    const st = stage(<SeatSheet seat={seat(mode)} gate={failed} onSave={s.onSave} />);
    st.press("seat-turn-off");
    await tick();
    assert.equal(s.sent.length, 1);
    assert.equal(s.sent[0].mode, "off");
  }
});

test("a failed save says so", async () => {
  assert.equal(await seatPress("off", seat("decide"), passed, "", spy(null).onSave), "Not saved. The seat did not change.");
  assert.equal(await seatPress("on", seat("shadow"), passed, "yes", spy({ ok: false }).onSave), "Not saved. The seat did not change.");
  assert.equal(await seatPress("on", seat("shadow"), passed, "yes", async () => { throw new Error("x"); }), "Not saved. The seat did not change.");
  assert.equal(await seatPress("on", seat("shadow"), passed, "yes", spy().onSave), null);
  assert.match(stage(<SeatSheet seat={seat("decide")} gate={passed} onSave={spy().onSave} start={{ said: "Not saved. The seat did not change." }} />).html, />Not saved\. The seat did not change\.</);
});

test("the Decisions screen: left out, nothing changes; given, the sheet is added and nothing else moves", () => {
  const props = { seat: seat("shadow"), gate: failed, onSave: spy().onSave };
  const before = stage(<AdminDecisions />).html;
  const after = stage(<AdminDecisions seatSheet={props} />).html;
  const part = stage(<SeatSheet {...props} />).html;
  assert.ok(after.includes(part), "the sheet is drawn whole");
  assert.equal(after.replace(part, ""), before, "every other part is the same");
});
