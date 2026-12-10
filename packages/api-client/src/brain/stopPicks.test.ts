// A2-S17: read the picked reasons of the stops.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readStopPicks } from "./stopPicks";
import { fakeDb, MISSING } from "./testFake";

const r = (o: Record<string, unknown>) => ({ order_id: "o1", code: "not_at_home", words: null, is_fix: false, at: "2026-12-10T10:00:00Z", ...o });

test("a rider pick comes back", async () => {
  const { client, asked } = fakeDb({ stop_reasons: { data: [r({})] } });
  assert.deepEqual(await readStopPicks(["o1"], client), { o1: { code: "not_at_home", by: "person", words: null } });
  assert.deepEqual(asked, ["stop_reasons", "select order_id, code, words, is_fix, at", "order_id in o1", "order at asc"]);
});

test("an admin fix is by owner", async () => {
  const { client } = fakeDb({ stop_reasons: { data: [r({ code: "kitchen_problem", is_fix: true, words: null })] } });
  assert.deepEqual(await readStopPicks(["o1"], client), { o1: { code: "kitchen_problem", by: "owner", words: null } });
});

test("the owner wins, then the newest person", async () => {
  const rows = [r({ at: "2026-12-10T10:00:00Z", code: "refused_at_door" }), r({ at: "2026-12-10T09:00:00Z", code: "kitchen_problem", is_fix: true }), r({ at: "2026-12-10T11:00:00Z", code: "other", words: "gate band tha" })];
  assert.deepEqual((await readStopPicks(["o1"], fakeDb({ stop_reasons: { data: rows } }).client))?.o1, { code: "kitchen_problem", by: "owner", words: null });
  const people = [r({ at: "2026-12-10T11:00:00Z", code: "other", words: "gate band tha" }), r({ at: "2026-12-10T10:00:00Z", code: "refused_at_door" })];
  assert.deepEqual((await readStopPicks(["o1"], fakeDb({ stop_reasons: { data: people } }).client))?.o1, { code: "other", by: "person", words: "gate band tha" });
});

test("no table is no answer; no ids is no ask", async () => {
  assert.equal(await readStopPicks(["o1"], fakeDb({ stop_reasons: { error: MISSING } }).client), null);
  assert.equal(await readStopPicks(["o1"], fakeDb({ stop_reasons: { throws: true } }).client), null);
  const { client, asked } = fakeDb({});
  assert.deepEqual(await readStopPicks([], client), {});
  assert.deepEqual(asked, []);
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
  assert.notEqual(await readStopPicks(["o1"], bothAtOnce([[r({})]], -1)), null);
  assert.equal(await readStopPicks(["o1"], bothAtOnce([[r({})]], 0)), null);
});
