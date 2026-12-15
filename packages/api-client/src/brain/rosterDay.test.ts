import { test } from "node:test";
import assert from "node:assert/strict";
import { readRosterDay } from "./rosterDay";
import { fakeDb, MISSING } from "./testFake";

const DAY = "2026-12-12", NOW = "2026-12-12T23:00:00+05:30";
const at = (hm: string) => new Date(`${DAY}T${hm}:00+05:30`).toISOString();
const KITCHENS = { data: [{ id: "k1", active: true, opens_at: "11:00", closes_at: "15:00" }] };
const onOff = (id: string, on: boolean, hm: string) => ({ thing: "rider", thing_id: id, field: "online", old_value: !on, new_value: on, at: at(hm), by_role: "rider" });
const LINES = [onOff("A", true, "11:00"), onOff("A", false, "15:00"), onOff("B", true, "12:00"), onOff("B", false, "14:40"), onOff("C", true, "12:40"), onOff("C", false, "13:30")];
const TRIPS: [string, string, string][] = [
  ["A", "11:20", "11:40"], ["A", "12:05", "12:25"], ["B", "12:10", "12:32"], ["C", "12:40", "13:02"], ["A", "13:00", "13:20"], ["B", "13:02", "13:24"],
  ["C", "13:05", "13:27"], ["A", "13:25", "13:47"], ["B", "13:30", "13:52"], ["A", "13:50", "14:12"], ["B", "14:05", "14:25"], ["A", "14:20", "14:40"],
];
const ORDERS = TRIPS.map(([r, , d], i) => ({ id: `o${i}`, rider_id: r, delivered_at: at(d), created_at: at("11:00") }));
const EVENTS = TRIPS.flatMap(([, g], i) => [{ order_id: `o${i}`, event: "order.ready", created_at: at(g) }, { order_id: `o${i}`, event: "order.assigned", created_at: at(g) }]);
const full = () => fakeDb({ kitchens: KITCHENS, state_changes: { data: LINES }, orders: { data: ORDERS }, order_events: { data: EVENTS } });

test("a full day gives the whole view", async () => {
  const v = await readRosterDay(DAY, NOW, full().client);
  assert.equal(v?.roster.length, 4);
  assert.ok(v?.ledger);
  assert.deepEqual(v?.verdicts, { [`${DAY}T11`]: "right", [`${DAY}T12`]: "right", [`${DAY}T13`]: "short by 1.5", [`${DAY}T14`]: "right" });
  assert.equal(v?.dayNumber, 1.6);
});

test("no online lines give the roster only", async () => {
  const v = await readRosterDay(DAY, NOW, fakeDb({ kitchens: KITCHENS, state_changes: { error: MISSING }, orders: { data: ORDERS }, order_events: { data: EVENTS } }).client);
  assert.equal(v?.roster.length, 4);
  assert.deepEqual([v?.ledger, v?.verdicts, v?.dayNumber], [null, null, null]);
});

test("no forecast gives the floor", async () => {
  const v = await readRosterDay(DAY, NOW, full().client);
  assert.ok(v?.roster.every((r) => r.decision.chose.riders === 1 && r.decision.chose.basis === "no forecast"));
});

test("a failed kitchens read is no answer", async () => {
  assert.equal(await readRosterDay(DAY, NOW, fakeDb({ kitchens: { error: { message: "down" } } }).client), null);
  assert.equal(await readRosterDay(DAY, NOW, fakeDb({ kitchens: { throws: true } }).client), null);
});

test("kitchen data and an error together is no answer", async () => {
  const q = { select: () => q, then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: KITCHENS.data, error: { message: "x" } }).then(ok) };
  assert.equal(await readRosterDay(DAY, NOW, { from: () => q } as never), null);
});

// W18: 12 Dec is a Saturday; the four Saturdays before are 14, 21, 28 Nov and 5 Dec.
test("W18: a busy hour gets more than the floor; a quiet hour keeps the floor; a failed read gives the floor", async () => {
  const past = ["2026-11-14", "2026-11-21", "2026-11-28", "2026-12-05"].flatMap((d) => [
    ...Array.from({ length: 10 }, (_, i) => ({ id: `${d}-b${i}`, kitchen_id: "k1", created_at: new Date(`${d}T13:10:00+05:30`).toISOString() })),
    { id: `${d}-q`, kitchen_id: "k1", created_at: new Date(`${d}T12:10:00+05:30`).toISOString() },
  ]);
  const db = fakeDb({ kitchens: KITCHENS, state_changes: { data: LINES }, orders: { data: [...ORDERS.map((o) => ({ ...o, kitchen_id: "k1" })), ...past] }, order_events: { data: EVENTS } });
  const riders = (v: Awaited<ReturnType<typeof readRosterDay>>, h: string) => v?.roster.find((r) => r.seen.slot === `${DAY}T${h}`)?.decision.chose;
  const v = await readRosterDay(DAY, NOW, db.client);
  assert.equal(riders(v, "13")?.basis, "forecast");
  assert.ok((riders(v, "13")?.riders ?? 0) > 1, "busy hour is above the floor");
  assert.deepEqual([riders(v, "12")?.basis, riders(v, "12")?.riders], ["forecast", 1], "quiet hour keeps the floor");
  assert.equal(riders(v, "11")?.basis, "no forecast", "an hour with no past orders has no forecast");
  const cap = Array.from({ length: 1000 }, (_, i) => ({ id: `c${i}`, kitchen_id: "k1", created_at: new Date(`2026-12-05T13:10:00+05:30`).toISOString() }));
  const full = await readRosterDay(DAY, NOW, fakeDb({ kitchens: KITCHENS, state_changes: { data: LINES }, orders: { data: cap }, order_events: { data: EVENTS } }).client);
  assert.ok(full?.roster.every((r) => r.decision.chose.basis === "no forecast" && r.decision.chose.riders === 1), "a full page is no answer: the floor");
});

test("W19: a verdict shows only for an hour that has ended", async () => {
  const v = await readRosterDay(DAY, `${DAY}T13:30:00+05:30`, full().client);
  assert.equal(v?.verdicts?.[`${DAY}T11`], "right", "a past hour keeps its verdict");
  assert.ok(`${DAY}T12` in (v?.verdicts ?? {}), "the hour that just ended keeps its verdict");
  assert.equal(v?.verdicts?.[`${DAY}T13`], undefined, "the current hour has no verdict");
  assert.equal(v?.verdicts?.[`${DAY}T14`], undefined, "a later hour has no verdict");
  const at2 = await readRosterDay(DAY, `${DAY}T14:00:00+05:30`, full().client);
  assert.equal(at2?.verdicts?.[`${DAY}T13`], "short by 1.5", "an hour ended at exactly now keeps its short-by verdict");
  assert.equal(at2?.verdicts?.[`${DAY}T14`], undefined);
});
