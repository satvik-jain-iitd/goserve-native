import { test } from "node:test";
import assert from "node:assert/strict";
import { readShownTimes } from "./shownTimes";
import { fakeDb, MISSING } from "./testFake";

const t = (hm: string) => `2026-12-11T${hm}:00+05:30`;
const row = (order_id: string, lo: number, hm: string) => ({ order_id, at: t(hm), surface: "live", status: "preparing", lo_min: lo, hi_min: lo + 10, floor_min: null, late: false });

test("it reads the shown times of the asked orders, in time order, in the shape of F1-S05", async () => {
  const db = fakeDb({ shown_times: { data: [row("o1", 9, "13:25"), row("o1", 30, "13:00"), row("o2", 20, "13:05"), row("o1", 24, "13:10")] } });
  const lines = await readShownTimes(["o1"], db.client);
  assert.deepEqual(lines?.map((l) => [l.orderId, l.low, l.at]), [["o1", 30, t("13:00")], ["o1", 24, t("13:10")], ["o1", 9, t("13:25")]]);
  assert.deepEqual(lines?.[0], { orderId: "o1", at: t("13:00"), status: "preparing", low: 30, high: 40, floor: null, late: false, surface: "live" });
  assert.deepEqual(db.asked, ["shown_times", "select order_id, at, surface, status, lo_min, hi_min, floor_min, late", "order_id in o1", "order at asc"]);
});

test("a missing table is no answer, and nothing is thrown", async () => {
  assert.equal(await readShownTimes(["o1"], fakeDb({ shown_times: { error: MISSING } }).client), null);
  assert.equal(await readShownTimes(["o1"], fakeDb({ shown_times: { throws: true } }).client), null);
});

test("an order with no line is an empty list; no ids asks nothing", async () => {
  assert.deepEqual(await readShownTimes(["o1"], fakeDb({ shown_times: { data: [] } }).client), []);
  const db = fakeDb({});
  assert.deepEqual(await readShownTimes([], db.client), []);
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
  const rows = [row("o1", 9, "13:25")];
  assert.equal((await readShownTimes(["o1"], bothAtOnce([rows], -1)))?.length, 1);
  assert.equal(await readShownTimes(["o1"], bothAtOnce([rows], 0)), null);
});
