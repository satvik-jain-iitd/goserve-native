import { test } from "node:test";
import assert from "node:assert/strict";
import { readNotebook } from "./notebook";
import { fakeDb, MISSING } from "./testFake";

const t = (hm: string) => `2026-12-11T${hm}:00+05:30`;
const Q = { from: "2026-12-11T00:00:00+05:30", to: "2026-12-12T00:00:00+05:30" };
const order = (id: string, kitchen_id: string, hm: string) => ({ id, kitchen_id, status: "delivered", created_at: t(hm), promised_at: null, total_paise: 30000, items: [{ qty: 1 }] });
const shown = (lo: number, hm: string) => ({ order_id: "o1", at: t(hm), surface: "live", status: "preparing", lo_min: lo, hi_min: lo + 10, floor_min: null, late: false });
const db = (o: Record<string, unknown> = {}, synth = false) => fakeDb({
  orders: { data: [order("o1", "k1", "13:00"), order("o2", "k2", "14:00")] },
  kitchens: { data: [{ id: "k1", synthetic: false }, { id: "k2", synthetic: synth }] },
  order_events: { data: [{ order_id: "o1", event: "order.placed", created_at: t("13:00") }, { order_id: "o1", event: "order.delivered", created_at: t("13:41") }, { order_id: "o2", event: "order.placed", created_at: t("14:00") }] },
  shown_times: { data: [shown(30, "13:00"), shown(24, "13:10"), shown(9, "13:25")] },
  ...o,
});

test("two orders give two rows, the first with its shown times", async () => {
  const rows = await readNotebook(Q, db().client);
  assert.equal(rows?.length, 2);
  assert.equal(rows?.[0].firstShownMin, 30);
  assert.equal(rows?.[0].lastShownMin, 9);
  assert.equal(rows?.[0].totalMin, 41);
  assert.equal(rows?.[1].firstShownMin, null);
});

test("a missing shown-time table still gives the rows, with no shown minutes", async () => {
  const rows = await readNotebook(Q, db({ shown_times: { error: MISSING } }).client);
  assert.equal(rows?.length, 2);
  assert.ok(rows?.every((r) => r.firstShownMin === null && r.lastShownMin === null));
});

test("synthetic rows only when asked", async () => {
  assert.equal((await readNotebook(Q, db({}, true).client))?.length, 1);
  assert.equal((await readNotebook({ ...Q, withSynthetic: true }, db({}, true).client))?.length, 2);
});

test("a failed orders or steps read is no answer", async () => {
  assert.equal(await readNotebook(Q, db({ orders: { error: { message: "down" } } }).client), null);
  assert.equal(await readNotebook(Q, db({ order_events: { error: { message: "down" } } }).client), null);
});
