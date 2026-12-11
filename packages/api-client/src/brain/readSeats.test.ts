import { test } from "node:test";
import assert from "node:assert/strict";
import { readSeats } from "./readSeats";

// A fake rpc only (as in liveAddresses.test.ts).
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};
const ROWS = [{ key: "seat:rider_choice:k1", version: 4, value: { mode: "shadow", adviser: "fake-nearest@1" }, created_at: "2026-12-12T04:30:00Z" }];

test("the seats of a kitchen come back as rows", async () => {
  const f = fake({ ok: true, seats: ROWS });
  assert.deepEqual(await readSeats("k1", f.c), ROWS);
  assert.deepEqual(f.seen, [["get_decision_seats_v1", { p_kitchen: "k1" }]]);
});

test("a server without the function gives null", async () => {
  assert.equal(await readSeats("k1", fake(null, { code: "PGRST202", message: "Could not find the function" }).c), null);
  assert.equal(await readSeats("k1", fake({ ok: true, seats: ROWS }, { message: "x" }).c), null);
  assert.equal(await readSeats("k1", fake({ ok: true, seats: "no" }).c), null);
});

test("a caller who is not an admin gives null", async () => {
  assert.equal(await readSeats("k1", fake(null, { message: "not_admin" }).c), null);
});

test("offline gives null, never a throw", async () => {
  assert.equal(await readSeats("k1", { rpc: async () => { throw new TypeError("offline"); } } as never), null);
});
