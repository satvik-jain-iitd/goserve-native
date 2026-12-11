import { test } from "node:test";
import assert from "node:assert/strict";
import { readMyConsent, saveConsent } from "./consentLines";

// A fake rpc (as in liveAddresses.test.ts) and a from() chain that keeps the table, the select text and the order call.
const fakeRpc = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const fakeFrom = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  const q = {
    select: (cols: string) => (seen.push(["select", cols]), q),
    order: (k: string, o: unknown) => (seen.push(["order", k, o]), q),
    then: (ok: (r: unknown) => unknown) => Promise.resolve({ data, error }).then(ok),
  };
  return { seen, c: { from: (t: string) => (seen.push(["from", t]), q) } as never };
};
const ROWS = [
  { user_id: "u1", role: "customer", purpose: "P5", notice_version: "notice@1.0.0", given: true, at: "2026-12-10T04:30:00+00:00" },
  { user_id: "u1", role: "customer", purpose: "P5", notice_version: "notice@1.0.0", given: false, at: "2026-12-11T04:30:00+00:00" },
];

test("saveConsent sends the three values to consent_set_v1 and answers true on ok", async () => {
  const f = fakeRpc({ ok: true });
  assert.equal(await saveConsent("P5", true, "notice@1.0.0", f.c), true);
  assert.deepEqual(f.seen, [["consent_set_v1", { p_purpose: "P5", p_given: true, p_notice_version: "notice@1.0.0" }]]);
});

test("saveConsent answers null on an error, on ok false and when rpc throws", async () => {
  assert.equal(await saveConsent("P5", true, "notice@1.0.0", fakeRpc(null, { code: "PGRST205" }).c), null);
  assert.equal(await saveConsent("P5", true, "notice@1.0.0", fakeRpc({ ok: false }).c), null);
  assert.equal(await saveConsent("P5", true, "notice@1.0.0", fakeRpc({ ok: true }, { message: "x" }).c), null);
  assert.equal(await saveConsent("P5", true, "notice@1.0.0", { rpc: async () => { throw new Error("network"); } } as never), null);
});

test("readMyConsent asks consent_lines in time order and maps two rows", async () => {
  const f = fakeFrom(ROWS);
  assert.deepEqual(await readMyConsent(f.c), [
    { userId: "u1", role: "customer", purpose: "P5", noticeVersion: "notice@1.0.0", given: true, at: "2026-12-10T04:30:00+00:00" },
    { userId: "u1", role: "customer", purpose: "P5", noticeVersion: "notice@1.0.0", given: false, at: "2026-12-11T04:30:00+00:00" },
  ]);
  assert.deepEqual(f.seen, [["from", "consent_lines"], ["select", "user_id, role, purpose, notice_version, given, at"], ["order", "at", { ascending: true }]]);
});

test("readMyConsent answers null on a missing table and when from throws", async () => {
  assert.equal(await readMyConsent(fakeFrom(null, { code: "PGRST205", message: "Could not find the table" }).c), null);
  assert.equal(await readMyConsent(fakeFrom(ROWS, { message: "x" }).c), null);
  assert.equal(await readMyConsent({ from: () => { throw new Error("network"); } } as never), null);
});
