import { test } from "node:test";
import assert from "node:assert/strict";
import { readOrderStages } from "./orderStages";
import { fakeDb } from "./testFake";

const t = (hm: string) => `2026-12-11T${hm}:00+05:30`;
const ev = (order_id: string, event: string, hm: string) => ({ order_id, event, created_at: t(hm) });

test("each order gets its own step times, in the shape of F1-S21", async () => {
  const db = fakeDb({ order_events: { data: [ev("o1", "order.placed", "13:00"), ev("o1", "order.delivered", "13:41"), ev("o2", "order.placed", "14:00"), ev("o3", "order.placed", "15:00")] } });
  assert.deepEqual(await readOrderStages(["o1", "o2"], db.client), { o1: { placed: t("13:00"), delivered: t("13:41") }, o2: { placed: t("14:00") } });
  assert.deepEqual(db.asked, ["order_events", "select order_id, event, created_at", "order_id in o1,o2"]);
});

test("a failed read is no answer; nothing is thrown", async () => {
  assert.equal(await readOrderStages(["o1"], fakeDb({ order_events: { error: { message: "down" } } }).client), null);
  assert.equal(await readOrderStages(["o1"], fakeDb({ order_events: { throws: true } }).client), null);
});

test("no order, no call", async () => {
  const db = fakeDb({});
  assert.deepEqual(await readOrderStages([], db.client), {});
  assert.deepEqual(db.asked, []);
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
  const rows = [ev("o1", "order.placed", "13:00")];
  assert.notEqual(await readOrderStages(["o1"], bothAtOnce([rows], -1)), null);
  assert.equal(await readOrderStages(["o1"], bothAtOnce([rows], 0)), null);
});
