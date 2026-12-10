import { test } from "node:test";
import assert from "node:assert/strict";
import { readStateChanges } from "./stateChanges";
import { fakeDb, MISSING } from "./testFake";

const t = (hm: string) => `2026-12-11T${hm}:00+05:30`;
const row = (thing: string, field: string, old: unknown, nu: unknown, at: string) => ({ thing, thing_id: "r1", field, old_value: old, new_value: nu, at, by_role: "rider" });
const Q = { thing: "rider" as const, thingId: "r1", from: "2026-12-11T00:00:00+05:30", to: "2026-12-12T00:00:00+05:30" };

test("it asks state_changes for one thing in a window, in time order, in the shape of F1-S02", async () => {
  const db = fakeDb({ state_changes: { data: [row("rider", "online", true, false, t("14:30")), row("rider", "online", false, true, t("12:00"))] } });
  const lines = await readStateChanges(Q, db.client);
  assert.deepEqual(lines, [
    { thing: "rider", id: "r1", field: "online", old: false, new: true, at: t("12:00"), role: "rider" },
    { thing: "rider", id: "r1", field: "online", old: true, new: false, at: t("14:30"), role: "rider" },
  ]);
  assert.deepEqual(db.asked, ["state_changes", "select thing, thing_id, field, old_value, new_value, at, by_role", "thing=rider", "thing_id=r1", `at>=${Q.from}`, `at<${Q.to}`, "order at asc"]);
});

test("a missing table, or a thrown error, is no answer", async () => {
  assert.equal(await readStateChanges(Q, fakeDb({ state_changes: { error: MISSING } }).client), null);
  assert.equal(await readStateChanges(Q, fakeDb({ state_changes: { throws: true } }).client), null);
});

test("an empty window is an empty list, not null", async () => {
  assert.deepEqual(await readStateChanges(Q, fakeDb({ state_changes: { data: [] } }).client), []);
});

test("a row the shape refuses is dropped", async () => {
  const rows = [row("rider", "online", false, true, t("12:00")), row("rider", "opens_at", "09:00", "10:00", t("12:10")), row("rider", "online", true, false, t("13:00"))];
  assert.equal((await readStateChanges(Q, fakeDb({ state_changes: { data: rows } }).client))?.length, 2);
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
  const rows = [row("rider", "online", false, true, t("12:00"))];
  assert.equal((await readStateChanges(Q, bothAtOnce([rows], -1)))?.length, 1);
  assert.equal(await readStateChanges(Q, bothAtOnce([rows], 0)), null);
});
