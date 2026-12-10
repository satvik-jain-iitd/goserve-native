// FND-0178 (S16a-3): the open order's minutes, as web App.tsx 913-925 (d7bd1305, story 1015): read now, on each status change
// and every 30 s; a failed read keeps the last answer. Another order starts from none. The React effect itself is not run here
// (no effect runner is installed); its parts are: which order is read, the timing, and which answer the screen gets.
import "../../../../test-setup";
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import type { liveOrders } from "@goserve/api-client";
import { etaFor, followEta, followId } from "./eta";

const E1: liveOrders.Eta = { lo: 25, late: false, at: "2026-12-10T14:00:00Z", floor: 9 };
const E2: liveOrders.Eta = { lo: 18, late: true, at: "2026-12-10T14:07:00Z", floor: 9 };
const settle = () => new Promise((r) => setImmediate(r));

test("only an order that is not delivered or cancelled, in a live build, is read", () => {
  assert.equal(followId({ id: "o-1", status: "preparing" }, true), "o-1");
  assert.equal(followId({ id: "o-1", status: "out_for_delivery" }, true), "o-1");
  assert.equal(followId({ id: "o-1", status: "delivered" }, true), null);
  assert.equal(followId({ id: "o-1", status: "cancelled" }, true), null);
  assert.equal(followId({ id: "o-1", status: "preparing" }, false), null);
  assert.equal(followId(null, true), null);
});

test("read at once, then every 30 s, one read at a time; a null or failed read keeps the last answer", async () => {
  mock.timers.enable({ apis: ["setInterval"] });
  try {
    const answers: (liveOrders.Eta | null | Error)[] = [E1, null, new Error("down"), E2];
    const asked: string[] = [];
    const got: liveOrders.Eta[] = [];
    const stop = followEta("o-1", async (id) => { asked.push(id); const a = answers[asked.length - 1]; if (a instanceof Error) throw a; return a ?? null; }, (e) => got.push(e));
    await settle();
    assert.deepEqual([asked.length, got], [1, [E1]]);
    mock.timers.tick(29_999); await settle();
    assert.equal(asked.length, 1, "not before 30 s");
    mock.timers.tick(1); await settle();
    assert.deepEqual([asked.length, got], [2, [E1]], "a null read keeps the last answer");
    mock.timers.tick(30_000); await settle();
    assert.deepEqual([asked.length, got], [3, [E1]], "a failed read keeps the last answer");
    mock.timers.tick(30_000); await settle();
    assert.deepEqual([asked.length, got], [4, [E1, E2]]);
    assert.deepEqual(asked, ["o-1", "o-1", "o-1", "o-1"]);
    stop();
    mock.timers.tick(90_000); await settle();
    assert.equal(asked.length, 4, "no read after stop");
  } finally {
    mock.timers.reset();
  }
});

test("an answer that comes after stop is dropped", async () => {
  let answer: (e: liveOrders.Eta) => void = () => {};
  const got: liveOrders.Eta[] = [];
  const stop = followEta("o-1", () => new Promise((r) => { answer = r; }), (e) => got.push(e));
  stop();
  answer(E1);
  await settle();
  assert.deepEqual(got, []);
});

test("the screen gets this order's own answer while it is open; another order starts from none", () => {
  const kept = { id: "o-1", eta: E1 };
  assert.deepEqual(etaFor(kept, { id: "o-1", status: "preparing" }, true), E1);
  assert.equal(etaFor(kept, { id: "o-2", status: "preparing" }, true), null, "another order starts from none");
  assert.equal(etaFor(kept, { id: "o-1", status: "delivered" }, true), null);
  assert.equal(etaFor(kept, { id: "o-1", status: "preparing" }, false), null);
  assert.equal(etaFor(null, { id: "o-1", status: "preparing" }, true), null);
});

test("S28c followEta: a change of the tracking row reads the minutes again; stop ends the watch", async () => {
  let told: () => void = () => {}, stopped = 0, reads = 0;
  const stop = followEta("o-1", async () => { reads++; return null; }, () => {}, 60_000, (id, f) => { assert.equal(id, "o-1"); told = f; return () => { stopped++; }; });
  try {
    assert.equal(reads, 1);
    told(); assert.equal(reads, 2);
  } finally { stop(); }   // a failed check never leaves the 60 s timer open
  assert.equal(stopped, 1);
  told(); assert.equal(reads, 2);   // a late event after stop reads nothing
});
