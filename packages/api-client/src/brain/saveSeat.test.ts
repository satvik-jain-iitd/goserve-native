import { test } from "node:test";
import assert from "node:assert/strict";
import { saveSeat } from "./saveSeat";

// A fake rpc that counts its calls. No other client is made in this file.
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const OFF = { kitchenId: "k1", kind: "rider_choice", mode: "off" } as const;

test("one save calls the server once with the values", async () => {
  const f = fake({ ok: true, version: 5 });
  assert.deepEqual(await saveSeat(OFF, f.c), { ok: true, version: 5 });
  assert.deepEqual(f.seen, [["set_decision_seat_v1", { p_kitchen: "k1", p_kind: "rider_choice", p_mode: "off", p_adviser: null, p_daily_cap: 0, p_yes_note: null }]]);
});

test("a server without the function gives null", async () => {
  assert.equal(await saveSeat(OFF, fake(null, { code: "PGRST202", message: "Could not find the function" }).c), null);
});

test("a refused yes says why", async () => {
  const decide = { ...OFF, mode: "decide" as const, adviser: "fake-nearest@1" };
  assert.deepEqual(await saveSeat(decide, fake(null, { message: "needs_owner_yes" }).c), { ok: false, why: "needs_owner_yes" });
  assert.deepEqual(await saveSeat(decide, fake(null, { message: "not_admin" }).c), { ok: false, why: "not_admin" });
  assert.deepEqual(await saveSeat(decide, fake(null, { message: "invalid_seat" }).c), { ok: false, why: "invalid_seat" });
  assert.deepEqual(await saveSeat(decide, fake(null, { message: "boom" }).c), { ok: false, why: "not_saved" });
  assert.deepEqual(await saveSeat(decide, fake({ ok: false }).c), { ok: false, why: "not_saved" });
});

test("only the fake is touched", async () => {
  let calls = 0;
  const offline = { rpc: async () => { calls++; throw new TypeError("offline"); } } as never;
  assert.equal(await saveSeat(OFF, offline), null);
  assert.equal(calls, 1);
});
