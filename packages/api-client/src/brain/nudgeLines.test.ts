import { test } from "node:test";
import assert from "node:assert/strict";
import type { DecisionLine } from "@goserve/brain";
import { rowOfLine } from "./decisionLines";
import { answerNudgeLine, saveNudgeLine } from "./nudgeLines";

const LINE: DecisionLine = {
  id: "nudge:k1:2026-12-11T07:20:00.000Z", kind: "nudge", at: "2026-12-11T07:20:00.000Z", kitchenId: "k1",
  seen: { rush: "rush", shownToday: 0 }, ruleVersion: "nudge@1", chose: { show: true, slotFrom: "2026-12-11T14:00:00+05:30", reason: "kitchen_full_now", shown: false },
};
function fake(answer: { data?: unknown; error?: unknown; throws?: boolean }) {
  const calls: [string, unknown][] = [];
  const rpc = async (name: string, args: unknown) => {
    calls.push([name, args]);
    if (answer.throws) throw new Error("network");
    return { data: answer.data ?? null, error: answer.error ?? null };
  };
  return { client: { rpc } as never, calls };
}

test("a good line is sent once", async () => {
  const f = fake({ data: LINE.id });
  assert.equal(await saveNudgeLine(LINE, f.client), true);
  assert.deepEqual(f.calls, [["save_nudge_line_v1", { p_line: rowOfLine(LINE) }]]);
});

test("a failed save is false and never throws", async () => {
  assert.equal(await saveNudgeLine(LINE, fake({ error: { code: "PGRST202", message: "Could not find the function" } }).client), false);
  let after = false;
  assert.equal(await saveNudgeLine(LINE, fake({ throws: true }).client), false);
  after = true;
  assert.equal(after, true);
  assert.equal(await saveNudgeLine(LINE, fake({ data: "another-id" }).client), false);
});

test("data and an error together is false", async () => {
  assert.equal(await saveNudgeLine(LINE, fake({ data: LINE.id, error: { message: "x" } }).client), false);
});

test("a retry sends the same id", async () => {
  const f = fake({ data: LINE.id });
  await saveNudgeLine(LINE, f.client);
  await saveNudgeLine(LINE, f.client);
  assert.deepEqual(f.calls.map(([, a]) => (a as { p_line: { id: string } }).p_line.id), [LINE.id, LINE.id]);
});

test("other kinds and bad lines are not sent", async () => {
  const f = fake({ data: LINE.id });
  assert.equal(await saveNudgeLine({ ...LINE, kind: "promise" }, f.client), false);
  assert.equal(await saveNudgeLine({ ...LINE, chose: {} }, f.client), false);
  assert.equal(await saveNudgeLine({ ...LINE, seen: { phone: "1" } }, f.client), false);
  assert.equal(f.calls.length, 0);
});

const ANSWER = { answer: "took_later", orderId: "o9" } as const;

test("the answer is sent once", async () => {
  const f = fake({ data: true });
  assert.equal(await answerNudgeLine(LINE.id, ANSWER, f.client), true);
  assert.deepEqual(f.calls, [["answer_nudge_line_v1", { p_id: LINE.id, p_answer: "took_later", p_order: "o9" }]]);
});

test("a failed answer is false", async () => {
  assert.equal(await answerNudgeLine(LINE.id, ANSWER, fake({ error: { message: "down" } }).client), false);
  assert.equal(await answerNudgeLine(LINE.id, ANSWER, fake({ throws: true }).client), false);
  assert.equal(await answerNudgeLine(LINE.id, ANSWER, fake({ data: true, error: { message: "x" } }).client), false);
  assert.equal(await answerNudgeLine(LINE.id, ANSWER, fake({ data: "yes" }).client), false);
});

test("left is never sent", async () => {
  const f = fake({ data: true });
  assert.equal(await answerNudgeLine(LINE.id, { answer: "left", orderId: "o9" } as never, f.client), false);
  assert.equal(f.calls.length, 0);
});
