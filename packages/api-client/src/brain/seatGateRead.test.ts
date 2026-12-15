// W17B: one seat, its scorecard and its gate, from the seats and the last modelDays of the diary. No test calls a server.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { DecisionKind, DecisionLine, SeatRow } from "@goserve/brain";
import { readSeatGate } from "./seatGateRead";

const seat = (kind: DecisionKind, mode: string): SeatRow =>
  ({ key: `seat:${kind}:k1`, version: 1, value: { mode, adviser: "fake@1" }, created_at: "2026-12-01T00:00:00.000Z" });
const line = (at: string): DecisionLine =>
  ({ id: `ready_time:${at}`, kind: "ready_time", at, kitchenId: "k1", seen: {}, ruleVersion: "r@1", chose: { readyMin: 20 },
    shadow: { adviser: "fake", version: "1", chose: { readyMin: 18, status: "ok" }, ms: 100 }, outcome: { readyMin: 19 } } as DecisionLine);
const LINES = ["2026-12-14", "2026-12-15", "2026-12-16"].map((d) => line(`${d}T06:00:00.000Z`));

test("W17B: a failed seats or diary read is no answer", async () => {
  assert.equal(await readSeatGate("k1", "ready_time", "2026-12-16", { seats: async () => null, lines: async () => LINES }), null);
  assert.equal(await readSeatGate("k1", "ready_time", "2026-12-16", { seats: async () => [seat("ready_time", "shadow")], lines: async () => null }), null);
});

test("W17B: few lines give the judged reason and no pass; an off seat still gets its gate", async () => {
  const asked: string[][] = [];
  for (const mode of ["shadow", "off"]) {
    const r = await readSeatGate("k1", "ready_time", "2026-12-16", { seats: async () => [seat("ready_time", mode)], lines: async (days) => (asked.push(days), LINES) });
    assert.equal(r?.seat.mode, mode);
    assert.equal(r?.card.judged, 3);
    assert.equal(r?.gate.pass, false);
    assert.equal(r?.gate.why[0], "Only 3 judged decisions. It needs 200.");
  }
  assert.deepEqual(asked[0], ["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"], "the brief's 7 model days");
});

test("W17B: a kind with no scorer is no answer", async () => {
  assert.equal(await readSeatGate("k1", "nudge", "2026-12-16", { seats: async () => [], lines: async () => [] }), null);
});
