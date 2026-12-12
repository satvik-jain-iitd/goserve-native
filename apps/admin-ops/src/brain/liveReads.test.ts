// W13 and W14: the admin app's live AI reads map to the screen's props; a failed read or a build that is not live leaves undefined.
import test from "node:test";
import assert from "node:assert/strict";
import type { DecisionLine } from "@goserve/brain";
import type { liveBrain } from "@goserve/api-client";
import { kitchenSeats, orderRisk, orderStopLine } from "./liveReads";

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
