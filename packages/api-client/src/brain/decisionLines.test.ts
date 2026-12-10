// F2-S15: save a line (server function save_decision_line_v1, a proposal of F2-S23).
import { test } from "node:test";
import assert from "node:assert/strict";
import { rowOfLine, saveDecisionLine } from "./decisionLines";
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
