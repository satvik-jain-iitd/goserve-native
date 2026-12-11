import { test } from "node:test";
import assert from "node:assert/strict";
import { checkOrderRisk } from "./riskCheck";

// A fake rpc only (as in riskSignals.test.ts).
const fake = (data: unknown, error: unknown = null) => ({ rpc: async () => ({ data, error }) }) as never;
const SIGNALS = { pastDelivered: 0, pastRefused: 0, pastNotHome: 0, pastMoneyNotCollected: 0, ordersLast60Min: 0, billPaise: 65000, firstOrder: true, placedHour: 13 };
const Q = { orderId: "o1", kitchenId: "k1", at: "2026-12-12T13:05:00+05:30" };

test("a line in shadow", async () => {
  const line = await checkOrderRisk(Q, fake({ ok: true, signals: SIGNALS }));
  assert.equal(line?.kind, "risk");
  assert.equal(line?.ruleVersion, "risk_rule@1");
  assert.equal(line?.orderId, "o1");
  assert.equal(line?.kitchenId, "k1");
  assert.deepEqual(line?.chose, { level: "check", reasons: ["big_first_bill"], action: "none", wouldBe: "kitchen_calls_first" });
});

test("no function", async () => {
  assert.equal(await checkOrderRisk(Q, fake(null, { code: "PGRST202" })), null);
});

test("same id on a retry", async () => {
  const a = await checkOrderRisk(Q, fake({ ok: true, signals: SIGNALS }));
  const b = await checkOrderRisk(Q, fake({ ok: true, signals: SIGNALS }));
  assert.ok(a?.id);
  assert.equal(a?.id, b?.id);
});

test("a time that is not ISO is null", async () => {
  assert.equal(await checkOrderRisk({ ...Q, at: "noon" }, fake({ ok: true, signals: SIGNALS })), null);
});
