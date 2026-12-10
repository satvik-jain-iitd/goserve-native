// A2-S03: read the stopped orders of a time window.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readStopOrders } from "./stops";
import { fakeDb, MISSING } from "./testFake";

const W = { from: "2026-12-10T00:00:00+05:30", to: "2026-12-11T00:00:00+05:30" };
const events = [
  { order_id: "o1", kitchen_id: "k1", actor: "kitchen", created_at: "2026-12-10T07:00:00Z", event: "order.cancelled" },
  { order_id: "o2", kitchen_id: "k1", actor: "customer", created_at: "2026-12-10T08:00:00Z", event: "order.cancelled" },
  { order_id: "o3", kitchen_id: "k1", actor: "rider", created_at: "2026-12-10T09:00:00Z", event: "order.delivered" },
  { order_id: "o4", kitchen_id: "k2", actor: "kitchen", created_at: "2026-12-10T09:30:00Z", event: "order.cancelled" },
];
const orders = [
  { id: "o1", kitchen_id: "k1", status: "cancelled", created_at: "2026-12-10T06:55:00Z", cancel_reason: "Sorry, paneer khatam ho gaya hai", cancelled_by: "kitchen" },
  { id: "o2", kitchen_id: "k1", status: "cancelled", created_at: "2026-12-10T07:50:00Z", cancel_reason: null, cancelled_by: "customer" },
  { id: "o3", kitchen_id: "k1", status: "delivered", created_at: "2026-12-10T08:20:00Z", cancel_reason: null, cancelled_by: null },
  { id: "o4", kitchen_id: "k2", status: "cancelled", created_at: "2026-12-10T09:20:00Z", cancel_reason: "Kitchen busy", cancelled_by: "kitchen" },
];

test("it finds the stops by their cancel event, then reads those orders", async () => {
  const { client, asked } = fakeDb({ order_events: { data: events }, orders: { data: orders } });
  const out = await readStopOrders({ ...W, kitchenId: "k1" }, client);
  assert.deepEqual(asked, [
    "order_events", "select order_id, kitchen_id, actor, created_at", "event=order.cancelled", `created_at>=${W.from}`, `created_at<${W.to}`, "kitchen_id=k1",
    "orders", "select id, kitchen_id, status, created_at, cancel_reason, cancelled_by", "id in o1,o2",
  ]);
  assert.deepEqual(out, [
    { orderId: "o1", kitchenId: "k1", status: "cancelled", placedAt: "2026-12-10T06:55:00Z", stoppedAt: "2026-12-10T07:00:00Z", cancelReason: "Sorry, paneer khatam ho gaya hai", cancelledBy: "kitchen", cancelActor: "kitchen" },
    { orderId: "o2", kitchenId: "k1", status: "cancelled", placedAt: "2026-12-10T07:50:00Z", stoppedAt: "2026-12-10T08:00:00Z", cancelReason: null, cancelledBy: "customer", cancelActor: "customer" },
  ]);
});

test("a kitchen id narrows the ask; with none, every kitchen comes back", async () => {
  const { client, asked } = fakeDb({ order_events: { data: events }, orders: { data: orders } });
  const all = await readStopOrders(W, client);
  assert.equal(asked.some((a) => a.startsWith("kitchen_id=")), false);
  assert.deepEqual(all?.map((s) => s.orderId), ["o1", "o2", "o4"]);
});

test("an error is no answer", async () => {
  assert.equal(await readStopOrders(W, fakeDb({ order_events: { error: MISSING }, orders: { data: orders } }).client), null);
  assert.equal(await readStopOrders(W, fakeDb({ order_events: { data: events }, orders: { error: { message: "x" } } }).client), null);
  assert.equal(await readStopOrders(W, fakeDb({ order_events: { throws: true } }).client), null);
});

test("no stop is an empty list, and orders is not asked", async () => {
  const { client, asked } = fakeDb({ order_events: { data: [] }, orders: { data: orders } });
  assert.deepEqual(await readStopOrders(W, client), []);
  assert.equal(asked.includes("orders"), false);
});

test("no personal column is asked", async () => {
  const { client, asked } = fakeDb({ order_events: { data: events }, orders: { data: orders } });
  await readStopOrders(W, client);
  assert.doesNotMatch(asked.join(" "), /customer_name|customer_phone|address|drop_lat|drop_lng/);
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
  const datas = [events.slice(0, 1), orders.slice(0, 1)];
  assert.equal((await readStopOrders(W, bothAtOnce(datas, -1)))?.length, 1);
  for (const bad of [0, 1]) assert.equal(await readStopOrders(W, bothAtOnce(datas, bad)), null, `read ${bad}`);
});
