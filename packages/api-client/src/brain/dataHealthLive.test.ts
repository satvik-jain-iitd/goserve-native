import { test } from "node:test";
import assert from "node:assert/strict";
import { checkHealthDayLive } from "./dataHealthLive";
import { fakeDb } from "./testFake";

const DAY = "2026-12-10";
const at = (hms: string) => `${DAY}T${hms}+05:30`;
const ev = (order_id: string, event: string, created_at: string, kitchen_id = "k-hsr") =>
  ({ order_id, kitchen_id, event: `order.${event}`, created_at, actor: "u-1", reason: "x", by_user: "u-1" });
const full = (id: string, ready = "13:20:00") => [
  ev(id, "placed", at("13:00:00")), ev(id, "accepted", at("13:01:00")), ev(id, "preparing", at("13:02:00")), ev(id, "ready", at(ready)),
  ev(id, "picked_up", at("13:25:00")), ev(id, "arriving", at("13:38:00")), ev(id, "delivered", at("13:41:00")),
];
const db = (o: Record<string, unknown> = {}) => fakeDb({
  order_events: { data: [...full("o-1"), ...full("o-2", "13:24:50"), ev("o-9", "delivered", "2026-12-09T13:00:00+05:30")] },
  kitchens: { data: [{ id: "k-hsr", synthetic: false }, { id: "k9", synthetic: true }] },
  ...o,
});

test("two delivered orders, one with a late Ready: 2 checked, 1 clean, one ready_at_pickup", async () => {
  const r = await checkHealthDayLive(DAY, db().client);
  assert.equal(r?.summary.ordersChecked, 2);
  assert.equal(r?.summary.ordersClean, 1);
  assert.deepEqual(r?.summary.perCheck, { ready_at_pickup: 1 });
  assert.deepEqual(r?.findings.map((f) => [f.orderId, f.check]), [["o-2", "ready_at_pickup"]]);
});

test("a failed read of the ends, the steps or the kitchens gives null", async () => {
  assert.equal(await checkHealthDayLive(DAY, db({ order_events: { error: { message: "down" } } }).client), null);
  assert.equal(await checkHealthDayLive(DAY, db({ order_events: { throws: true } }).client), null);
  assert.equal(await checkHealthDayLive(DAY, db({ kitchens: { error: { message: "down" } } }).client), null);
});

test("a failure of the second read alone gives null", async () => {
  type From = { from: (t: string) => unknown };
  const ok = db().client as From, broken = fakeDb({ order_events: { throws: true } }).client as From;
  let n = 0;
  const client = { from: (t: string) => (t === "order_events" && ++n === 2 ? broken.from(t) : ok.from(t)) } as never;
  assert.equal(await checkHealthDayLive(DAY, client), null);
});

test("it asks only ids, kitchens and event times: no actor, reason, by_user, and never rider_pings", async () => {
  const d = db();
  await checkHealthDayLive(DAY, d.client);
  const selects = d.asked.filter((a) => a.startsWith("select "));
  assert.deepEqual([...selects].sort(), ["select id", "select order_id", "select order_id, kitchen_id, event, created_at"]);
  for (const bad of ["actor", "reason", "by_user"]) assert.ok(!selects.join(" ").includes(bad), bad);
  assert.ok(!d.asked.includes("rider_pings"));
  assert.ok(d.asked.includes("synthetic=true"));
});

test("no order ended that day: 0 checked, share null, order_events asked once", async () => {
  const d = db({ order_events: { data: [ev("o-9", "delivered", "2026-12-09T13:00:00+05:30")] } });
  const r = await checkHealthDayLive(DAY, d.client);
  assert.equal(r?.summary.ordersChecked, 0);
  assert.equal(r?.summary.cleanShare, null);
  assert.equal(d.asked.filter((a) => a === "order_events").length, 1);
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

test("data and an error at once is null, on each of the three reads", async () => {
  const datas = [[{ order_id: "o-1" }], [{ id: "k9" }], full("o-1")];
  assert.notEqual(await checkHealthDayLive(DAY, bothAtOnce(datas, -1)), null);
  for (const bad of [0, 1, 2]) assert.equal(await checkHealthDayLive(DAY, bothAtOnce(datas, bad)), null, `read ${bad}`);
});
