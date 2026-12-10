// A2-S24: read the events of each stopped order.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readStopEvents } from "./stopEvents";

type Per = Record<string, { data?: unknown[]; error?: unknown; throws?: boolean }>;
// A fake that answers by the order_id passed to eq, so one order can fail alone.
const fake = (per: Per) => {
  const asked: string[] = [];
  const from = (name: string) => {
    asked.push(name);
    let id = "";
    const q = {
      select: (cols: string) => (asked.push(`select ${cols}`), q),
      eq: (k: string, v: string) => (asked.push(`${k}=${v}`), (id = v), q),
      order: (k: string, o?: { ascending?: boolean }) => (asked.push(`order ${k} ${o?.ascending === false ? "desc" : "asc"}`), q),
      then: (ok: (r: unknown) => unknown, bad?: (e: unknown) => unknown) => {
        const a = per[id] ?? { data: [] };
        return a.throws ? Promise.reject(new Error("network")).then(ok, bad) : Promise.resolve({ data: a.error ? null : a.data, error: a.error ?? null }).then(ok, bad);
      },
    };
    return q;
  };
  return { client: { from } as never, asked };
};
const o1 = [
  { event: "order.placed", actor: "customer", created_at: "2026-12-10T06:30:00Z" },
  { event: "order.cancelled", actor: "kitchen", created_at: "2026-12-10T06:34:00Z" },
];

test("each order gets its own events, oldest first", async () => {
  const { client, asked } = fake({ o1: { data: o1 } });
  const out = await readStopEvents(["o1"], client);
  assert.deepEqual(asked, ["order_events", "select event, actor, created_at", "order_id=o1", "order created_at asc"]);
  assert.deepEqual(out, { o1: [
    { event: "order.placed", actor: "customer", at: "2026-12-10T06:30:00Z" },
    { event: "order.cancelled", actor: "kitchen", at: "2026-12-10T06:34:00Z" },
  ] });
});

test("one bad read nulls only that order", async () => {
  assert.deepEqual(await readStopEvents(["o1", "o2"], fake({ o1: { data: o1 }, o2: { error: { message: "x" } } }).client), { o1: (await readStopEvents(["o1"], fake({ o1: { data: o1 } }).client)).o1, o2: null });
  const thrown = await readStopEvents(["o1", "o2"], fake({ o1: { data: o1 }, o2: { throws: true } }).client);
  assert.equal(thrown.o2, null);
  assert.equal(thrown.o1?.length, 2);
});

test("no ids, no ask", async () => {
  const { client, asked } = fake({});
  assert.deepEqual(await readStopEvents([], client), {});
  assert.deepEqual(asked, []);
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

test("data and an error at once is null for that order", async () => {
  const rows = [{ event: "order.cancelled", actor: "kitchen", created_at: "2026-12-10T07:00:00Z" }];
  assert.deepEqual(await readStopEvents(["o1"], bothAtOnce([rows], -1)), { o1: [{ event: "order.cancelled", actor: "kitchen", at: "2026-12-10T07:00:00Z" }] });
  assert.deepEqual(await readStopEvents(["o1"], bothAtOnce([rows], 0)), { o1: null });
});
