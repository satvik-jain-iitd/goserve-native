import { test } from "node:test";
import assert from "node:assert/strict";
import type { CookLine, CookPlanChose } from "@goserve/brain";
import { cookPlanRowsOf, istClock } from "./cookPlanRows";

const at = (hm: string, d = "12") => new Date(`2026-12-${d}T${hm}:00+05:30`).toISOString();
const line = (startBy: string, portions = 60, batches = [20, 20, 20], dishName = "Dal Tadka"): CookLine =>
  ({ dishId: "d-dal", dishName, portions, batches, small: false, startBy: at(startBy), readyBy: at(startBy), forecast: portions });
const plan = (o: Partial<CookPlanChose>): CookPlanChose => ({ basis: "forecast", lines: [], clashes: [], limitKnown: false, noCard: [], toOrder: [], ...o });

test("the India clock", () => {
  assert.equal(istClock(at("11:10")), "11:10");
  assert.equal(istClock("2026-12-11T20:05:00.000Z"), "01:35");
});

test("one line gives one dish row", () => {
  assert.deepEqual(cookPlanRowsOf(plan({ lines: [line("11:10")] })), [{ kind: "dish", title: "Dal Tadka", line: "Cook 60 · 3 batches · start by 11:10" }]);
});

test("lines starting 12:40 and 11:10 come out 11:10 first", () => {
  const rows = cookPlanRowsOf(plan({ lines: [line("12:40", 20, [20]), line("11:10")] }));
  assert.deepEqual(rows.map((r) => r.line), ["Cook 60 · 3 batches · start by 11:10", "Cook 20 · 1 batch · start by 12:40"]);
});

test("no plan says cook as you do", () => {
  const empty = [{ kind: "empty", title: "No plan today. Cook as you do." }];
  assert.deepEqual(cookPlanRowsOf(null), empty);
  assert.deepEqual(cookPlanRowsOf(plan({ basis: "none" })), empty);
});

test("a clash comes after the dish rows", () => {
  const rows = cookPlanRowsOf(plan({ lines: [line("11:10")], clashes: [{ from: at("11:20"), to: at("11:50"), needs: 5, limit: 4, dishes: ["Dal Tadka", "Jeera Rice"] }] }));
  assert.deepEqual(rows[1], { kind: "clash", title: "11:20 to 11:50: 5 pots, you have 4." });
  assert.equal(rows.length, 2);
});

test("no cook card is the last row", () => {
  const rows = cookPlanRowsOf(plan({ lines: [line("11:10")], noCard: ["Jeera Rice", "Kheer"] }));
  assert.deepEqual(rows[rows.length - 1], { kind: "no_card", title: "No cook card yet: Jeera Rice, Kheer." });
});

test("one batch says 1 batch", () => {
  assert.equal(cookPlanRowsOf(plan({ lines: [line("11:10", 20, [20])] }))[0].line, "Cook 20 · 1 batch · start by 11:10");
});
