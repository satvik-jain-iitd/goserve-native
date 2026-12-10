// 2-S14: one call reads a kitchen's past orders and gives its score and the plain line.
import { test } from "node:test";
import assert from "node:assert/strict";
import { READY_TIME_GOLDEN, type ReadyTimeGoldenKitchen } from "@goserve/brain";
import { readReadyTimeScore } from "./readyTimeScore";
import { fakeDb } from "./testFake";

const SINCE = "2026-11-01T00:00:00.000Z";
const [A, B] = READY_TIME_GOLDEN.kitchens;

/** The three tables made from one golden kitchen; `fail` names a table that answers with an error. */
function tablesOf(k: ReadyTimeGoldenKitchen, prep: number, fail?: string) {
  const events = k.orders.flatMap((o) => [
    { order_id: o.orderId, kitchen_id: k.kitchenId, event: "order.accepted", created_at: o.acceptedAt },
    ...(o.readyAt ? [{ order_id: o.orderId, kitchen_id: k.kitchenId, event: "order.ready", created_at: o.readyAt }] : []),
    ...(o.cancelledAt ? [{ order_id: o.orderId, kitchen_id: k.kitchenId, event: "order.cancelled", created_at: o.cancelledAt }] : []),
  ]);
  const t: Record<string, { data?: Record<string, unknown>[]; error?: unknown }> = {
    kitchens: { data: [{ id: k.kitchenId, name: k.name, prep_minutes: prep }] },
    order_events: { data: events },
    orders: { data: k.orders.map((o) => ({ id: o.orderId, items: [{ qty: 1 }] })) },
  };
  if (fail) t[fail] = { error: { message: "x" } };
  return fakeDb(t);
}

test("the rule's score over every order matches the golden set", async () => {
  const s = await readReadyTimeScore(A.kitchenId, SINCE, tablesOf(A, 15).client);
  assert.deepEqual(s?.all, READY_TIME_GOLDEN.expect["golden-a"].rule);
  assert.equal(s?.kitchenName, "Kitchen A");
});

test("rule and median are compared on the same orders only", async () => {
  const s = await readReadyTimeScore(A.kitchenId, SINCE, tablesOf(A, 15).client);
  assert.equal(s?.rule.n, 1);
  assert.equal(s?.median.n, 1);
  assert.equal(s?.rule.dropped, 3);
  assert.equal(s?.median.dropped, 3);
  assert.equal(s?.pass, false);
  assert.match(s?.line ?? "", /Too many bad Ready taps to judge\.$/);
});

test("a kitchen where the median never speaks still gets a line", async () => {
  const s = await readReadyTimeScore(B.kitchenId, SINCE, tablesOf(B, 20).client);
  assert.equal(s?.all.n, 6);
  assert.equal(s?.median.n, 0);
  assert.equal(s?.pass, false);
  assert.equal(s?.line, "Kitchen B: the median has no guess yet.");
});

test("no finished orders gives a plain line", async () => {
  const s = await readReadyTimeScore(A.kitchenId, "2027-01-01T00:00:00.000Z", tablesOf(A, 15).client);
  assert.equal(s?.all.n, 0);
  assert.equal(s?.line, "No finished orders yet.");
  assert.equal(s?.pass, false);
});

test("a failed read of any of the three tables is no answer", async () => {
  for (const t of ["kitchens", "order_events", "orders"]) assert.equal(await readReadyTimeScore(A.kitchenId, SINCE, tablesOf(A, 15, t).client), null, t);
  assert.equal(await readReadyTimeScore("nobody", SINCE, tablesOf(A, 15).client), null);
});

test("a kitchens answer with data and an error at once is no answer", async () => {
  const db = tablesOf(A, 15);
  const kq = { select: () => kq, eq: () => kq, then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: [{ id: A.kitchenId, name: "Kitchen A", prep_minutes: 15 }], error: { message: "x" } }).then(ok) };
  const from = (name: string) => (name === "kitchens" ? kq : (db.client as { from: (n: string) => unknown }).from(name));
  assert.equal(await readReadyTimeScore(A.kitchenId, SINCE, { from } as never), null);
});

test("a throw anywhere is no answer", async () => {
  assert.equal(await readReadyTimeScore(A.kitchenId, SINCE, { from: () => { throw new Error("down"); } } as never), null);
});
