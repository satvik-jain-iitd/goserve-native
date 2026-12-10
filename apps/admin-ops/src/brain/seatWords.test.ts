import { test } from "node:test";
import assert from "node:assert/strict";
import { seatRowsOf } from "./seatWords";
import type { SeatRow } from "@goserve/brain";

const row = (kind: string, mode: string): SeatRow => ({
  key: `seat:${kind}:k1`, version: 2, created_at: "2026-12-12T04:30:00Z",
  value: { kind, kitchenId: "k1", mode, adviser: "fake-nearest@1", dailyCap: 500, by: "admin-1", at: "2026-12-12T10:00:00+05:30" },
});

test("no seats read means no rows, so the screen stays as today", () => {
  assert.equal(seatRowsOf(null, "k1"), null);
});

test("a shadow seat reads: the rule decides, a model watches", () => {
  const rows = seatRowsOf([row("rider_choice", "shadow")], "k1")!;
  assert.deepEqual(rows[0], { kind: "rider_choice", label: "Rider choice", words: "The rule decides. A model watches." });
  assert.equal(seatRowsOf([row("rider_choice", "shadow")], "k2")![0].words, "The rule decides.");
});

test("a decide seat reads: a model decides, the rule is the backup", () => {
  const rows = seatRowsOf([row("ready_time", "decide")], "k1")!;
  assert.deepEqual(rows.find((r) => r.kind === "ready_time"), { kind: "ready_time", label: "Ready time", words: "A model decides. The rule is the backup." });
});

test("no seat reads: the rule decides; nine rows in a fixed order", () => {
  const rows = seatRowsOf([], "k1")!;
  assert.equal(rows.length, 9);
  assert.deepEqual(rows.map((r) => r.label), ["Rider choice", "Delivery promise", "Ready time", "Kitchen pick", "Forecast", "Cook plan", "Nudge", "Roster", "Risk"]);
  assert.ok(rows.every((r) => r.words === "The rule decides."));
});
