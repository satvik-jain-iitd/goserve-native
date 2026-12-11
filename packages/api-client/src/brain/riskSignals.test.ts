import { test } from "node:test";
import assert from "node:assert/strict";
import { riskSignalsCheck } from "@goserve/brain";
import { readRiskSignals } from "./riskSignals";

// A fake rpc only (as in lostDemandSave.test.ts).
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const SIGNALS = { pastDelivered: 2, pastRefused: 1, pastNotHome: 0, pastMoneyNotCollected: 0, ordersLast60Min: 0, billPaise: 45000, firstOrder: false, placedHour: 13 };

test("a good answer", async () => {
  const f = fake({ ok: true, signals: SIGNALS });
  const out = await readRiskSignals("o1", f.c);
  assert.equal(out?.billRs, 450);
  assert.equal(out?.pastRefused, 1);
  assert.deepEqual(riskSignalsCheck(out), []);
  assert.deepEqual(f.seen, [["risk_signals_v1", { p_order: "o1" }]]);
});

test("no function yet", async () => {
  assert.equal(await readRiskSignals("o1", fake(null, { code: "PGRST202", message: "function not found" }).c), null);
  assert.equal(await readRiskSignals("o1", { rpc: async () => { throw new Error("network"); } } as never), null);
  assert.equal(await readRiskSignals("o1", fake({ ok: true, signals: SIGNALS }, { message: "x" }).c), null);
});

test("a personal key", async () => {
  assert.equal(await readRiskSignals("o1", fake({ ok: true, signals: { ...SIGNALS, phone: "9876543210" } }).c), null);
});

test("refused", async () => {
  assert.equal(await readRiskSignals("o1", fake({ ok: false, error: "not_allowed" }).c), null);
  assert.equal(await readRiskSignals("o1", fake({ ok: true, signals: { ...SIGNALS, billPaise: undefined } }).c), null);
});
