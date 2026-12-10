import { test } from "node:test";
import assert from "node:assert/strict";
import { readDayTrips } from "./dayTrips";
import { fakeDb, MISSING } from "./testFake";

const t = (hm: string) => `2026-12-12T${hm}:00+05:30`;
const order = (id: string, rider: string | null, delivered: string | null) => ({ id, rider_id: rider, delivered_at: delivered, created_at: t("12:30") });
const ev = (id: string, event: string, at: string) => ({ order_id: id, event, created_at: at });

test("it reads the orders of the day, then their two events", async () => {
  const db = fakeDb({
    orders: { data: [order("o1", "A", t("13:35")), order("o2", "B", t("13:32")), { ...order("o9", "A", null), created_at: t("23:59").replace("12T", "13T") }] },
    order_events: { data: [ev("o1", "order.ready", t("13:00")), ev("o1", "order.assigned", t("13:05")), ev("o2", "order.assigned", t("13:10")), ev("o1", "order.placed", t("12:30"))] },
  });
  assert.deepEqual(await readDayTrips("2026-12-12", db.client), [
    { orderId: "o1", riderId: "A", readyAt: t("13:00"), givenAt: t("13:05"), deliveredAt: t("13:35") },
    { orderId: "o2", riderId: "B", readyAt: null, givenAt: t("13:10"), deliveredAt: t("13:32") },
  ]);
  assert.deepEqual(db.asked, ["orders", "select id, rider_id, delivered_at", "created_at>=2026-12-11T18:30:00.000Z", "created_at<2026-12-12T18:30:00.000Z",
    "order_events", "select order_id, event, created_at", "order_id in o1,o2", "event in order.ready,order.assigned"]);
});

test("a cancelled order has no delivered time", async () => {
  const db = fakeDb({ orders: { data: [order("o1", "A", null)] }, order_events: { data: [ev("o1", "order.assigned", t("13:05"))] } });
  assert.equal((await readDayTrips("2026-12-12", db.client))?.[0].deliveredAt, null);
});

test("the last job given wins", async () => {
  const db = fakeDb({
    orders: { data: [order("o1", "B", t("13:40"))] },
    order_events: { data: [ev("o1", "order.assigned", t("13:12")), ev("o1", "order.assigned", t("13:05")), ev("o1", "order.ready", t("13:03")), ev("o1", "order.ready", t("13:00"))] },
  });
  assert.deepEqual(await readDayTrips("2026-12-12", db.client), [{ orderId: "o1", riderId: "B", readyAt: t("13:00"), givenAt: t("13:12"), deliveredAt: t("13:40") }]);
});

test("an order with no rider is not a trip, and a failed read is no answer", async () => {
  const none = fakeDb({ orders: { data: [order("o1", null, null)] }, order_events: { data: [] } });
  assert.deepEqual(await readDayTrips("2026-12-12", none.client), []);
  assert.equal(none.asked.includes("order_events"), false);
  assert.equal(await readDayTrips("2026-12-12", fakeDb({ orders: { error: MISSING } }).client), null);
  assert.equal(await readDayTrips("2026-12-12", fakeDb({ orders: { throws: true } }).client), null);
  assert.equal(await readDayTrips("2026-12-12", fakeDb({ orders: { data: [order("o1", "A", null)] }, order_events: { error: MISSING } }).client), null);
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
  const datas = [[order("o1", "A", t("13:35"))], [ev("o1", "order.assigned", t("13:05"))]];
  assert.equal((await readDayTrips("2026-12-12", bothAtOnce(datas, -1)))?.length, 1);
  for (const bad of [0, 1]) assert.equal(await readDayTrips("2026-12-12", bothAtOnce(datas, bad)), null, `read ${bad}`);
});
