import { test } from "node:test";
import assert from "node:assert/strict";
import { PROMISE_ORDER_COLS, readPromiseScore } from "./promiseScore";
import { fakeDb } from "./testFake";

const FROM = "2026-12-10T00:00:00+05:30", TO = "2026-12-11T00:00:00+05:30";
const row = (id: string, delivered: string | null, x: Record<string, unknown> = {}) => ({
  id, kitchen_id: "k1", status: "delivered", created_at: "2026-12-10T07:30:00Z", promised_at: "2026-12-10T08:15:00Z", delivered_at: delivered, ...x,
});
const ROWS = [row("o1", "2026-12-10T08:00:00Z"), row("o2", "2026-12-10T08:20:00Z"), row("o3", "2026-12-10T08:10:00Z")];

test("the fixed 45 is scored for one kitchen and one day", async () => {
  const s = await readPromiseScore("k1", FROM, TO, fakeDb({ orders: { data: [...ROWS, row("x", null, { kitchen_id: "k2" }), row("y", "2026-12-10T08:00:00Z", { promised_at: null })] } }).client);
  assert.deepEqual([s?.n, s?.onTimeShare, s?.meanEarlyMin], [3, 0.67, 6.67]);
});

test("only the six plain columns are asked", async () => {
  const db = fakeDb({ orders: { data: ROWS } });
  await readPromiseScore("k1", FROM, TO, db.client);
  assert.equal(PROMISE_ORDER_COLS, "id, kitchen_id, status, created_at, promised_at, delivered_at");
  assert.deepEqual(db.asked, ["orders", `select ${PROMISE_ORDER_COLS}`, "kitchen_id=k1", `created_at>=${FROM}`, `created_at<${TO}`]);
});

test("an error or a throw is no answer", async () => {
  assert.equal(await readPromiseScore("k1", FROM, TO, fakeDb({ orders: { error: { message: "down" } } }).client), null);
  assert.equal(await readPromiseScore("k1", FROM, TO, fakeDb({ orders: { throws: true } }).client), null);
  const throwing = { from: () => { throw new Error("boom"); } } as never;
  assert.equal(await readPromiseScore("k1", FROM, TO, throwing), null);
});

test("data and an error together is no answer", async () => {
  const q = { select: () => q, eq: () => q, gte: () => q, lt: () => q, then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: [ROWS[0]], error: { message: "x" } }).then(ok) };
  assert.equal(await readPromiseScore("k1", FROM, TO, { from: () => q } as never), null);
});
