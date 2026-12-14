// W13 and W14: the admin app's live AI reads map to the screen's props; a failed read or a build that is not live leaves undefined.
import test from "node:test";
import assert from "node:assert/strict";
import type { DecisionLine, StopLine } from "@goserve/brain";
import type { liveBrain } from "@goserve/api-client";
import { kitchenSeats, orderRisk, orderStopLine, saveStopFix } from "./liveReads";

type StopOrder = liveBrain.StopOrder;
const order = { id: "o1", kitchenId: "k1", status: "cancelled", createdAt: "2026-12-12T10:00:00.000Z" } as const;
const riskLine = (chose: Record<string, unknown>): DecisionLine => ({ id: "x", kind: "risk", at: "2026-12-12T10:01:00Z", seen: {}, ruleVersion: "risk@1", chose });
const stop: StopOrder = { orderId: "o1", kitchenId: "k1", status: "cancelled", placedAt: "2026-12-12T10:00:00.000Z", stoppedAt: "2026-12-12T10:04:00.000Z", cancelReason: "bhaiya aaj nahi bana payenge", cancelledBy: "kitchen", cancelActor: null };

test("W13 risk: the check's level and reasons become the risk prop", async () => {
  let asked: unknown;
  const r = await orderRisk(order, true, async (q) => { asked = q; return riskLine({ level: "check", reasons: ["big_first_bill"], action: "watch" }); });
  assert.deepEqual(r, { level: "check", reasons: ["big_first_bill"] });
  assert.deepEqual([(asked as { orderId: string }).orderId, (asked as { kitchenId: string }).kitchenId], ["o1", "k1"]);
});

test("W13 risk: null, a throw or a bad shape leaves the prop undefined", async () => {
  assert.equal(await orderRisk(order, true, async () => null), undefined);
  assert.equal(await orderRisk(order, true, async () => { throw new Error("down"); }), undefined);
  assert.equal(await orderRisk(order, true, async () => riskLine({ level: "huge" })), undefined);
});

test("W13 risk: not live, or no kitchen: no read", async () => {
  let calls = 0;
  const check = async () => { calls++; return null; };
  assert.equal(await orderRisk(order, false, check), undefined);
  assert.equal(await orderRisk({ ...order, kitchenId: undefined }, true, check), undefined);
  assert.equal(calls, 0);
});

test("W13 stop line: the cancelled order's stop becomes the stop line, with its words", async () => {
  let asked: { from: string; to: string; kitchenId?: string } | undefined;
  const l = await orderStopLine(order, true, async (q) => { asked = q; return [{ ...stop, orderId: "o9" }, stop]; });
  assert.equal(l?.orderId, "o1");
  assert.equal(l?.words, "bhaiya aaj nahi bana payenge");
  assert.equal(l?.by, "kitchen");
  assert.equal(asked?.from, order.createdAt);
  assert.equal(asked?.kitchenId, "k1");
});

test("W13 stop line: null, a throw or no row for the order leaves undefined", async () => {
  assert.equal(await orderStopLine(order, true, async () => null), undefined);
  assert.equal(await orderStopLine(order, true, async () => { throw new Error("down"); }), undefined);
  assert.equal(await orderStopLine(order, true, async () => [{ ...stop, orderId: "o9" }]), undefined);
});

test("W13 stop line: not live, or not cancelled: no read", async () => {
  let calls = 0;
  const read = async () => { calls++; return [stop]; };
  assert.equal(await orderStopLine(order, false, read), undefined);
  assert.equal(await orderStopLine({ ...order, status: "delivered" }, true, read), undefined);
  assert.equal(calls, 0);
});

test("W14 seats: the kitchen's seats become the seat rows", async () => {
  let asked = "";
  const rows = await kitchenSeats("k1", true, async (k) => { asked = k; return [{ key: "seat:ready_time:k1", version: 1, value: { mode: "decide" }, created_at: "2026-12-12T10:00:00Z" }]; });
  assert.equal(asked, "k1");
  assert.equal(rows?.length, 9);
  assert.equal(rows?.find((r) => r.kind === "rider_choice")?.words, "The rule decides.");
});

test("W14 seats: null or a throw leaves the prop undefined", async () => {
  assert.equal(await kitchenSeats("k1", true, async () => null), undefined);
  assert.equal(await kitchenSeats("k1", true, async () => { throw new Error("down"); }), undefined);
});

test("W14 seats: not live, or no kitchen: no read", async () => {
  let calls = 0;
  const read = async () => { calls++; return []; };
  assert.equal(await kitchenSeats("k1", false, read), undefined);
  assert.equal(await kitchenSeats(undefined, true, read), undefined);
  assert.equal(calls, 0);
});

// ---- W13b (A2-S21): the owner's fix saves through save_stop_reason_v1 ----
const fixLine = { orderId: "o1", kitchenId: "k1", by: "kitchen", code: "unknown" } as StopLine;

test("W13b: a fix saves the picked code for the order, checked against the stopper's list", async () => {
  const asked: unknown[] = [];
  await saveStopFix(fixLine, "kitchen_problem", async (...a) => (asked.push(a), true));
  assert.deepEqual(asked, [["o1", "kitchen", "kitchen_problem", null]]);
});

test("W13b: a save that is not true throws, so the sheet shows the failed line", async () => {
  await assert.rejects(saveStopFix(fixLine, "kitchen_problem", async () => null));
  await assert.rejects(saveStopFix(fixLine, "kitchen_problem", async () => ({ refused: "Pick a reason from the list." })));
  await assert.rejects(saveStopFix({ ...fixLine, by: "system" } as StopLine, "kitchen_problem", async () => true), /no person stopped it/);
});

// ---- L2 4(b): the saved pick shows as picked on the fix sheet ----
test("L2: the saved stop pick becomes the line's code; a failed pick read keeps the line", async () => {
  const asked: string[][] = [];
  const l = await orderStopLine(order, true, async () => [stop], async (ids) => (asked.push([...ids]), { o1: { code: "no_rider", by: "owner", words: null } }));
  assert.deepEqual([l?.code, l?.source], ["no_rider", "owner"]);
  assert.deepEqual(asked, [["o1"]]);
  const kept = await orderStopLine(order, true, async () => [stop], async () => null);
  assert.ok(kept && kept.source !== "owner" && kept.source !== "picked");
  assert.ok(await orderStopLine(order, true, async () => [stop], async () => { throw new Error("down"); }));
});
