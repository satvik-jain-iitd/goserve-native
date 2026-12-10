// F2-S15: save a line (server function save_decision_line_v1, a proposal of F2-S23). F2-S24: read the lines of a day.
import { test } from "node:test";
import assert from "node:assert/strict";
import { lineOfRow, readDecisionLines, rowOfLine, saveDecisionLine, DECISION_LINE_COLS } from "./decisionLines";
import { fakeDb, MISSING } from "./testFake";
import type { DecisionLine } from "@goserve/brain";

const ID = "promise:o-101:2026-12-11T07:00:00.000Z";
const line = (o: Partial<DecisionLine> = {}): DecisionLine => ({
  id: ID, kind: "promise", at: "2026-12-11T07:00:00.000Z", orderId: "o-101", kitchenId: "k-1",
  seen: { now: "2026-12-11T07:00:00.000Z", kitchenId: "k-1", queue: 3 }, ruleVersion: "promise_fixed@1", chose: { promisedMin: 45 }, ...o,
});
function fakeRpc(answer: { data: unknown; error: unknown } | "throw") {
  const calls: [string, unknown][] = [];
  const rpc = (name: string, args: unknown) => (calls.push([name, args]), answer === "throw" ? Promise.reject(new Error("network")) : Promise.resolve(answer));
  return { client: { rpc } as never, calls };
}

test("a good line is sent once and its id comes back", async () => {
  const db = fakeRpc({ data: ID, error: null });
  assert.equal(await saveDecisionLine(line(), db.client), ID);
  assert.deepEqual(db.calls, [["save_decision_line_v1", { p_line: rowOfLine(line()) }]]);
});

test("the row is snake_case and a missing field is null", () => {
  assert.deepEqual(rowOfLine(line({ kitchenId: undefined })), {
    id: ID, kind: "promise", at: "2026-12-11T07:00:00.000Z", order_id: "o-101", kitchen_id: null,
    seen: line().seen, rule_version: "promise_fixed@1", chose: { promisedMin: 45 }, shadow: null, outcome: null, outcome_at: null,
  });
});

test("a broken or personal line is not sent", async () => {
  const db = fakeRpc({ data: ID, error: null });
  assert.deepEqual(await saveDecisionLine(line({ chose: {} }), db.client), { refused: ["chose_empty"] });
  assert.deepEqual(await saveDecisionLine(line({ seen: { phone: "1" } }), db.client), { refused: ["personal_key:seen.phone"] });
  assert.equal(db.calls.length, 0);
});

test("no save function yet is no answer", async () => {
  assert.equal(await saveDecisionLine(line(), fakeRpc({ data: null, error: { code: "PGRST202", message: "Could not find the function" } }).client), null);
});

test("a retry gives the same id", async () => {
  const db = fakeRpc({ data: ID, error: null });
  const a = await saveDecisionLine(line(), db.client);
  const b = await saveDecisionLine(line(), db.client);
  assert.deepEqual([a, b], [ID, ID]);
  assert.deepEqual(db.calls.map(([, args]) => (args as { p_line: { id: string } }).p_line.id), [ID, ID]);
});

test("a network fault never stops the caller", async () => {
  let wentOn = false;
  const got = await saveDecisionLine(line(), fakeRpc("throw").client);
  wentOn = true;
  assert.equal(got, null);
  assert.equal(wentOn, true);
});

test("two rows come back as lines, with null fields left out", async () => {
  const a = rowOfLine(line({ orderId: undefined }));
  const b = rowOfLine(line({ id: "promise:o-102:2026-12-11T08:00:00.000Z", at: "2026-12-11T08:00:00.000Z", orderId: "o-102", outcome: { tookMin: 40 }, outcomeAt: "2026-12-11T08:40:00.000Z" }));
  const lines = await readDecisionLines("2026-12-11", fakeDb({ decision_lines: { data: [a, b] } }).client);
  assert.equal(lines?.length, 2);
  const first = lines?.find((l) => l.id === ID);
  for (const k of ["orderId", "shadow", "outcome", "outcomeAt"]) assert.equal(k in (first ?? {}), false, k);
  assert.deepEqual(lineOfRow(b), line({ id: b.id, at: b.at, orderId: "o-102", outcome: { tookMin: 40 }, outcomeAt: "2026-12-11T08:40:00.000Z" }));
});

test("the read asks for one India day", async () => {
  const db = fakeDb({ decision_lines: { data: [] } });
  await readDecisionLines("2026-12-11", db.client);
  assert.deepEqual(db.asked, ["decision_lines", `select ${DECISION_LINE_COLS}`, "at>=2026-12-11T00:00:00+05:30", "at<2026-12-12T00:00:00+05:30", "order at desc"]);
});

test("a missing table is no answer", async () => {
  assert.equal(await readDecisionLines("2026-12-11", fakeDb({ decision_lines: { error: MISSING } }).client), null);
  assert.equal(await readDecisionLines("2026-12-11", fakeDb({ decision_lines: { throws: true } }).client), null);
});

test("an empty day is an empty list", async () => {
  assert.deepEqual(await readDecisionLines("2026-12-11", fakeDb({ decision_lines: { data: [] } }).client), []);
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

test("data and an error at once: no id saved, and the read is null", async () => {
  assert.equal(await saveDecisionLine(line(), bothAtOnce([ID], -1)), ID);
  assert.equal(await saveDecisionLine(line(), bothAtOnce([ID], 0)), null);
  assert.notEqual(await readDecisionLines("2026-12-11", bothAtOnce([[rowOfLine(line())]], -1)), null);
  assert.equal(await readDecisionLines("2026-12-11", bothAtOnce([[rowOfLine(line())]], 0)), null);
});
