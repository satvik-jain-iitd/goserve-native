import { test } from "node:test";
import assert from "node:assert/strict";
import { readReadyTimeHistory } from "./readyTimeHistory";
import { fakeDb, MISSING } from "./testFake";

// India clock "HH:MM" on 11 Dec 2026 as an ISO time, as the server sends it.
const t = (hm: string) => new Date(Date.parse(`2026-12-11T${hm}:00.000+05:30`)).toISOString();
const ev = (order_id: string, event: string, hm: string, kitchen_id = "k1") => ({ order_id, kitchen_id, event, created_at: t(hm) });
const line = (qty: number) => ({ menu_item_id: "m", name: "thali", qty, price_paise: 100 });
const SINCE = "2026-11-27T07:30:00Z";

test("the Accept and the first Ready event make one row", async () => {
  const db = fakeDb({
    order_events: { data: [ev("o1", "order.accepted", "13:05"), ev("o1", "order.preparing", "13:06"), ev("o1", "order.ready", "13:19"), ev("o1", "order.ready", "13:25")] },
    orders: { data: [{ id: "o1", items: [line(1)] }] },
  });
  const rows = await readReadyTimeHistory("k1", SINCE, db.client);
  assert.equal(rows?.length, 1);
  assert.equal(rows?.[0].acceptedAt, "2026-12-11T07:35:00.000Z");
  assert.equal(rows?.[0].readyAt, "2026-12-11T07:49:00.000Z");
});

test("a cancelled order has no ready time and keeps its cancel time", async () => {
  const db = fakeDb({
    order_events: { data: [ev("o1", "order.accepted", "13:05"), ev("o1", "order.cancelled", "13:09")] },
    orders: { data: [{ id: "o1", items: [line(1)] }] },
  });
  const [row] = (await readReadyTimeHistory("k1", SINCE, db.client)) ?? [];
  assert.equal(row.readyAt, null);
  assert.equal(row.cancelledAt, "2026-12-11T07:39:00.000Z");
});

test("items are counted by qty and by line, and only id and items are asked", async () => {
  const db = fakeDb({
    order_events: { data: [ev("o1", "order.accepted", "13:05")] },
    orders: { data: [{ id: "o1", items: [line(2), line(1)], address: "secret" }] },
  });
  assert.deepEqual(await readReadyTimeHistory("k1", SINCE, db.client), [
    { orderId: "o1", acceptedAt: t("13:05"), readyAt: null, cancelledAt: null, itemCount: 3, lineCount: 2 },
  ]);
  const ordersAt = db.asked.indexOf("orders");
  assert.equal(db.asked[ordersAt + 1], "select id, items");
  assert.deepEqual(db.asked.filter((a) => a.startsWith("select")), ["select order_id, event, created_at", "select id, items"]);
});

test("only events since the start are asked, and rows come oldest first", async () => {
  const db = fakeDb({
    order_events: { data: [ev("o2", "order.accepted", "14:00"), ev("o1", "order.accepted", "13:00"), { ...ev("old", "order.accepted", "10:00"), created_at: "2026-11-20T05:00:00.000Z" }, ev("ok", "order.accepted", "12:00", "k2")] },
    orders: { data: [{ id: "o1", items: [] }, { id: "o2", items: [] }, { id: "old", items: [] }, { id: "ok", items: [] }] },
  });
  const rows = await readReadyTimeHistory("k1", SINCE, db.client);
  assert.deepEqual(rows?.map((r) => r.orderId), ["o1", "o2"]);
  assert.ok(db.asked.includes("created_at>=2026-11-27T07:30:00Z"));
  assert.ok(db.asked.includes("kitchen_id=k1"));
  assert.ok(db.asked.includes("event in order.accepted,order.ready,order.cancelled"));
});

test("a failed read of either table is no answer", async () => {
  const events = { data: [ev("o1", "order.accepted", "13:05")] };
  assert.equal(await readReadyTimeHistory("k1", SINCE, fakeDb({ order_events: { error: MISSING }, orders: { data: [] } }).client), null);
  assert.equal(await readReadyTimeHistory("k1", SINCE, fakeDb({ order_events: events, orders: { error: MISSING } }).client), null);
  assert.equal(await readReadyTimeHistory("k1", SINCE, fakeDb({ order_events: { throws: true } }).client), null);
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

test("data and an error at once is null, on each of the two reads", async () => {
  const datas = [[ev("o1", "order.accepted", "13:05"), ev("o1", "order.ready", "13:19")], [{ id: "o1", items: [line(1)] }]];
  assert.equal((await readReadyTimeHistory("k1", SINCE, bothAtOnce(datas, -1)))?.length, 1);
  for (const bad of [0, 1]) assert.equal(await readReadyTimeHistory("k1", SINCE, bothAtOnce(datas, bad)), null, `read ${bad}`);
});
