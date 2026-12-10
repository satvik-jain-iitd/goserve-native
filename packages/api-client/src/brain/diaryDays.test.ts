// F5-S19: the diary lines of some days, from the new table and the old rider log together.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readDiaryDays } from "./diaryDays";
import { rowOfLine } from "./decisionLines";
import { fakeDb, MISSING } from "./testFake";
import type { DecisionLine } from "@goserve/brain";

const newLine = (id: string, at: string): DecisionLine => ({
  id, kind: "promise", at, orderId: "o-1", kitchenId: "k-1", seen: { now: at }, ruleVersion: "promise_fixed@1", chose: { promisedMin: 45 },
});
const oldRow = (id: number, created_at: string) => ({ id, kitchen_id: "k-1", order_id: `o-${id}`, created_at, decision: { chosen_pick: "r-1", chosen_by: "rules" } });

const NEW = [newLine("n1", "2026-12-10T05:00:00.000Z"), newLine("n2", "2026-12-10T10:00:00.000Z")].map(rowOfLine);
const OLD = [oldRow(1, "2026-12-10T04:00:00.000Z"), oldRow(2, "2026-12-10T08:00:00.000Z"), oldRow(3, "2026-12-10T15:00:00.000Z"), oldRow(4, "2026-12-09T10:00:00.000Z"), oldRow(5, "2026-12-11T06:00:00.000Z")];

/** fakeDb plus limit(), which the old-log read chains last. */
function db(tables: Parameters<typeof fakeDb>[0]) {
  const f = fakeDb(tables);
  const from = (name: string) => {
    const q = (f.client as unknown as { from: (n: string) => Record<string, unknown> }).from(name);
    q.limit = (n: number) => (f.asked.push(`limit ${n}`), q);
    return q;
  };
  return { client: { from } as never, asked: f.asked };
}

test("new and old lines together", async () => {
  const lines = await readDiaryDays(["2026-12-10"], db({ decision_lines: { data: NEW }, decision_log: { data: OLD } }).client);
  assert.equal(lines?.length, 5);
  assert.deepEqual(lines?.map((l) => l.id).sort(), ["decision_log:1", "decision_log:2", "decision_log:3", "n1", "n2"]);
});

test("a missing new table leaves the old rows", async () => {
  const lines = await readDiaryDays(["2026-12-10"], db({ decision_lines: { error: MISSING }, decision_log: { data: OLD } }).client);
  assert.deepEqual(lines?.map((l) => l.id).sort(), ["decision_log:1", "decision_log:2", "decision_log:3"]);
});

test("no answer is null", async () => {
  assert.equal(await readDiaryDays(["2026-12-10"], db({ decision_lines: { error: MISSING }, decision_log: { error: { message: "x" } } }).client), null);
  assert.equal(await readDiaryDays(["2026-12-10"], db({ decision_lines: { throws: true }, decision_log: { throws: true } }).client), null);
});

test("one read per day and one old read", async () => {
  const days = ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"];
  const d = db({ decision_lines: { data: [] }, decision_log: { data: [] } });
  assert.deepEqual(await readDiaryDays(days, d.client), []);
  assert.equal(d.asked.filter((a) => a === "decision_lines").length, 7);
  assert.equal(d.asked.filter((a) => a === "decision_log").length, 1);
  assert.ok(d.asked.includes("created_at>=2026-12-04T00:00:00+05:30"));
  assert.ok(d.asked.includes("limit 2000"));
});

test("no days is an empty list and no read", async () => {
  const d = db({});
  assert.deepEqual(await readDiaryDays([], d.client), []);
  assert.equal(d.asked.length, 0);
});

test("data and an error at the same time is no answer", async () => {
  const chain: Record<string, unknown> = {};
  for (const k of ["select", "eq", "gte", "lt", "order", "limit"]) chain[k] = () => chain;
  chain.then = (ok: (r: unknown) => unknown) => Promise.resolve({ data: [NEW[0]], error: { message: "x" } }).then(ok);
  assert.equal(await readDiaryDays(["2026-12-10"], { from: () => chain } as never), null);
});
