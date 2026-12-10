import { test } from "node:test";
import assert from "node:assert/strict";
import { readRiderOnlineLines } from "./riderOnlineLines";
import { fakeDb, MISSING } from "./testFake";

const t = (hm: string) => `2026-12-12T${hm}:00+05:30`;
const row = (id: string, old: unknown, nu: unknown, at: string) => ({ thing: "rider", thing_id: id, field: "online", old_value: old, new_value: nu, at, by_role: "rider" });

test("it asks for one India day of rider online lines, oldest first", async () => {
  const db = fakeDb({ state_changes: { data: [row("r2", true, false, t("14:10")), row("r1", false, true, t("12:40"))] } });
  assert.deepEqual(await readRiderOnlineLines("2026-12-12", db.client), [
    { thing: "rider", id: "r1", field: "online", old: false, new: true, at: t("12:40"), role: "rider" },
    { thing: "rider", id: "r2", field: "online", old: true, new: false, at: t("14:10"), role: "rider" },
  ]);
  assert.deepEqual(db.asked, ["state_changes", "select thing, thing_id, field, old_value, new_value, at, by_role", "thing=rider", "field=online",
    "at>=2026-12-11T18:30:00.000Z", "at<2026-12-12T18:30:00.000Z", "order at asc"]);
});

test("a missing table is no answer", async () => {
  assert.equal(await readRiderOnlineLines("2026-12-12", fakeDb({ state_changes: { error: MISSING } }).client), null);
  assert.equal(await readRiderOnlineLines("2026-12-12", fakeDb({ state_changes: { throws: true } }).client), null);
});

test("a day with no lines is an empty list", async () => {
  assert.deepEqual(await readRiderOnlineLines("2026-12-12", fakeDb({ state_changes: { data: [] } }).client), []);
});

test("a row the shape refuses is dropped", async () => {
  const lines = await readRiderOnlineLines("2026-12-12", fakeDb({ state_changes: { data: [row("r1", true, true, t("12:00")), row("r1", false, true, t("12:40"))] } }).client);
  assert.deepEqual(lines?.map((l) => l.at), [t("12:40")]);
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
  const rows = [row("r1", false, true, t("12:40"))];
  assert.equal((await readRiderOnlineLines("2026-12-12", bothAtOnce([rows], -1)))?.length, 1);
  assert.equal(await readRiderOnlineLines("2026-12-12", bothAtOnce([rows], 0)), null);
});
