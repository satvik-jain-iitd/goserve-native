import { test } from "node:test";
import assert from "node:assert/strict";
import type { DecisionLine, HealthRun, HealthSummary, OrderRow, SeatRow } from "@goserve/brain";
import { readBriefInputs, type BriefReaders } from "./briefInputs";

let n = 0;
const row = (placedAt = "2026-12-10T07:00:00.000Z"): OrderRow => ({
  orderId: `o-${++n}`, kitchenId: "k1", status: "delivered", synthetic: false, placedAt,
  promisedMin: 45, totalMin: 35, keptPromise: true, lateMin: 0,
  stages: { accept: null, cook: null, shelf: null, ride: null, door: null, total: 35 },
  itemCount: 1, billPaise: 10000, firstShownMin: null, lastShownMin: null,
});
const summary = (checked: number, clean: number): HealthSummary =>
  ({ day: "2026-12-10", checkVersion: "data_health@1", ordersChecked: checked, ordersClean: clean, cleanShare: checked ? clean / checked : null, perCheck: {}, kitchens: [] });
const run: HealthRun = { day: "2026-12-10", status: "ok", summary: summary(40, 38), error: null };
const line = (i: number): DecisionLine => ({ id: `l${i}`, kind: "promise", at: "2026-12-10T07:00:00.000Z", orderId: `o-${i}`, kitchenId: "k1", seen: {}, ruleVersion: "promise_fixed@1", chose: {} });
const seat = (kind: string, mode: string): SeatRow => ({ key: `seat:${kind}:k1`, version: 1, value: { mode }, created_at: "2026-12-01T00:00:00.000Z" });

function fake(o: Partial<BriefReaders> = {}) {
  const asked = { notebook: [] as string[], diary: [] as string[][] };
  const r: BriefReaders = {
    notebook: async (day) => { asked.notebook.push(day); return Array.from({ length: day === "2026-12-10" ? 40 : 32 }, () => row()); },
    healthRun: async () => run,
    healthLive: async () => ({ summary: summary(2, 1) }),
    diary: async (days) => { asked.diary.push(days); return Array.from({ length: 9 }, (_, i) => line(i)); },
    kitchenNames: async () => ({ k1: "HSR Test Kitchen" }),
    seats: async () => [seat("promise", "off")],
    extraCameIn: async () => [],
    ...o,
  };
  return { r, asked };
}

test("every input is filled", async () => {
  const { r, asked } = fake();
  const x = await readBriefInputs("2026-12-10", r);
  assert.equal(x.day, "2026-12-10");
  assert.equal(x.rows?.length, 40);
  assert.equal(x.weekBefore?.length, 32);
  assert.deepEqual(x.health, { source: "night", run });
  assert.equal(x.lines?.length, 9);
  assert.deepEqual(x.kitchenNames, { k1: "HSR Test Kitchen" });
  assert.deepEqual(asked.notebook.sort(), ["2026-12-03", "2026-12-10"]);
});

test("a missing health table leaves the rest", async () => {
  const { r } = fake({ healthRun: async () => null, healthLive: async () => null });
  const x = await readBriefInputs("2026-12-10", r);
  assert.equal(x.health, null);
  assert.equal(x.rows?.length, 40);
});

test("the live check stands in", async () => {
  const { r } = fake({ healthRun: async () => null });
  assert.deepEqual((await readBriefInputs("2026-12-10", r)).health, { source: "live", summary: summary(2, 1) });
});

test("a reader that throws is null", async () => {
  const { r } = fake({ notebook: async () => { throw new Error("x"); }, extraCameIn: async () => { throw new Error("y"); } });
  const x = await readBriefInputs("2026-12-10", r);
  assert.equal(x.rows, null);
  assert.equal(x.weekBefore, null);
  assert.deepEqual(x.extraCameIn, []);
});

test("no watching seat, no model lines", async () => {
  const { r, asked } = fake();
  const x = await readBriefInputs("2026-12-10", r);
  assert.deepEqual(asked.diary, [["2026-12-10"]]);
  assert.equal(x.modelLines, null);
  assert.deepEqual(x.seats, [seat("promise", "off")]);
});

test("a watching seat reads the model days", async () => {
  const { r, asked } = fake({ seats: async () => [seat("promise", "shadow")] });
  const x = await readBriefInputs("2026-12-10", r);
  assert.deepEqual(asked.diary[1], ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"]);
  assert.equal(x.modelLines?.length, 9);
});

test("seats that all answer null give null", async () => {
  const { r } = fake({ seats: async () => null });
  assert.equal((await readBriefInputs("2026-12-10", r)).seats, null);
});
