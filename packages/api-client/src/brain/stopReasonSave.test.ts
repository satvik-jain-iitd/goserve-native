// A2-S16: save a picked reason after the stop. True or null, never a throw (architecture.md 3.2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { saveStopReason } from "./stopReasonSave";

const fake = (answer: unknown, rejects = false) => {
  const calls: unknown[] = [];
  const client = { rpc: async (name: string, args: unknown) => { calls.push([name, args]); if (rejects) throw new Error("network"); return answer; } } as never;
  return { client, calls };
};
const OK = { data: { ok: true }, error: null };

test("a pick is saved once", async () => {
  const { client, calls } = fake(OK);
  assert.equal(await saveStopReason("o1", "customer", "too_slow", null, client), true);
  assert.deepEqual(calls, [["save_stop_reason_v1", { p_order: "o1", p_code: "too_slow", p_words: null }]]);
});

test("long words are refused before the call", async () => {
  const { client, calls } = fake(OK);
  assert.deepEqual(await saveStopReason("o1", "customer", "other", "a".repeat(201), client), { refused: "Use 200 letters or fewer." });
  assert.deepEqual(calls, []);
  assert.equal(await saveStopReason("o1", "customer", "other", "a".repeat(200), client), true);
});

test("a code from another list is refused before the call", async () => {
  const { client, calls } = fake(OK);
  assert.deepEqual(await saveStopReason("o1", "customer", "dish_finished", null, client), { refused: "Pick a reason from the list." });
  assert.deepEqual(calls, []);
});

test("a failed save is null, never a throw", async () => {
  assert.equal(await saveStopReason("o1", "rider", "not_at_home", null, fake({ data: null, error: { code: "PGRST202", message: "Could not find the function" } }).client), null);
  assert.equal(await saveStopReason("o1", "rider", "not_at_home", null, fake({ data: { ok: false, error: "not_allowed" }, error: null }).client), null);
  assert.equal(await saveStopReason("o1", "rider", "not_at_home", null, fake(OK, true).client), null);
});

test("words go only with other", async () => {
  const a = fake(OK);
  await saveStopReason("o1", "rider", "not_at_home", "x", a.client);
  assert.deepEqual(a.calls, [["save_stop_reason_v1", { p_order: "o1", p_code: "not_at_home", p_words: null }]]);
  const b = fake(OK);
  await saveStopReason("o1", "rider", "other", "  gate band tha ", b.client);
  assert.deepEqual(b.calls, [["save_stop_reason_v1", { p_order: "o1", p_code: "other", p_words: "gate band tha" }]]);
});

// Rule 14: the server sends good data AND an error at once. `bad` is the call (0 = first) that gets the error; -1 is none.
const bothAtOnce = (datas: unknown[], bad: number) => {
  let n = 0;
  const next = () => {
    const i = n++;
    const chain: object = new Proxy({}, { get: (_, k) => (k === "then" ? (ok: (r: unknown) => unknown) => Promise.resolve({ data: datas[i], error: i === bad ? { message: "x" } : null }).then(ok) : () => chain) });
    return chain;
  };
  return { from: next, rpc: next } as never;
};

test("data and an error at once is not a save", async () => {
  assert.equal(await saveStopReason("o1", "customer", "too_slow", null, bothAtOnce([{ ok: true }], -1)), true);
  assert.equal(await saveStopReason("o1", "customer", "too_slow", null, bothAtOnce([{ ok: true }], 0)), null);
});
