import { test } from "node:test";
import assert from "node:assert/strict";
import { readRefusalCodes } from "./lostDemandRefusals";

// A fake run_log: every step records its arguments; the answer is fixed.
function fake(answer: { data?: unknown; error?: unknown; throws?: boolean }) {
  const asked: unknown[][] = [];
  const q = {
    select: (...a: unknown[]) => (asked.push(["select", ...a]), q),
    in: (...a: unknown[]) => (asked.push(["in", ...a]), q),
    not: (...a: unknown[]) => (asked.push(["not", ...a]), q),
    gte: (...a: unknown[]) => (asked.push(["gte", ...a]), q),
    lt: (...a: unknown[]) => (asked.push(["lt", ...a]), q),
    then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: answer.data ?? null, error: answer.error ?? null }).then(ok),
  };
  const from = (t: string) => { if (answer.throws) throw new Error("network"); asked.push(["from", t]); return q; };
  return { client: { from } as never, asked };
}

const at = (hm: string) => `2026-12-14T${hm}:00+05:30`;

test("it asks run_log for the day's refusals of quote and orders", async () => {
  const db = fake({ data: [{ error: "sold_out", created_at: at("13:10") }, { error: "kitchen_closed", created_at: at("15:40") }, { error: "price_changed", created_at: at("19:00") }] });
  assert.deepEqual(await readRefusalCodes("2026-12-14", db.client), [
    { code: "sold_out", at: at("13:10") }, { code: "kitchen_closed", at: at("15:40") }, { code: "price_changed", at: at("19:00") },
  ]);
  assert.deepEqual(db.asked, [
    ["from", "run_log"], ["select", "error, created_at"], ["in", "workflow", ["fn:quote", "fn:orders"]], ["not", "error", "is", null],
    ["gte", "created_at", "2026-12-14T00:00:00+05:30"], ["lt", "created_at", "2026-12-15T00:00:00+05:30"],
  ]);
});

test("an error is no answer", async () => {
  assert.equal(await readRefusalCodes("2026-12-14", fake({ error: { message: "permission denied" } }).client), null);
});

test("a throw is no answer", async () => {
  assert.equal(await readRefusalCodes("2026-12-14", fake({ throws: true }).client), null);
});

test("an empty day is an empty list", async () => {
  assert.deepEqual(await readRefusalCodes("2026-12-14", fake({ data: [] }).client), []);
});

test("a row with no error text is dropped", async () => {
  assert.deepEqual(await readRefusalCodes("2026-12-14", fake({ data: [{ error: "", created_at: at("13:10") }] }).client), []);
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

test("data and an error at once is null", async () => {
  const rows = [{ error: "sold_out", created_at: at("13:10") }];
  assert.equal((await readRefusalCodes("2026-12-14", bothAtOnce([rows], -1)))?.length, 1);
  assert.equal(await readRefusalCodes("2026-12-14", bothAtOnce([rows], 0)), null);
});
