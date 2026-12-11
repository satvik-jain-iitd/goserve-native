import { test } from "node:test";
import assert from "node:assert/strict";
import type { DecisionLine, NudgeHours, NudgeZone } from "@goserve/brain";
import { nudgeWatch, type NudgeWatchDeps, type NudgeWatchInput } from "./nudgeWatch";

const NOW = "2026-12-11T07:10:00.000Z"; // 12:40 in India
const HOURS: NudgeHours = { open: true, active: true, opensAt: "08:00", closesAt: "23:00" };
const zone = (state: NudgeZone["state"]): NudgeZone => ({ kitchenId: "k1", state, waiting: 6, riders: 2, updatedAt: "2026-12-11T07:08:00.000Z" });
const input = (o: Partial<NudgeWatchInput> = {}): NudgeWatchInput => ({ kitchenId: "k1", now: NOW, hours: HOURS, cartForNow: true, mode: "watch", ...o });

// Plain fake deps: a map store, a save that records.
const deps = (o: Partial<NudgeWatchDeps> & { day?: string } = {}) => {
  const saved: DecisionLine[] = [];
  const kept = new Map<string, string>(o.day ? [["gs_nudge_day", o.day]] : []);
  const d: NudgeWatchDeps = {
    readZone: async () => zone("slow"),
    readBooked: async () => ({}),
    forecastByHour: null,
    save: async (line) => (saved.push(line), true),
    store: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v) },
    ...o,
  };
  return { d, saved, kept };
};

test("a rush in watch mode saves a silent line and draws nothing", async () => {
  const f = deps();
  const out = await nudgeWatch(input(), f.d);
  assert.equal(out.showSlot, null);
  assert.equal(f.saved.length, 1);
  assert.equal(f.saved[0].chose.shown, false);
  assert.equal(out.line, f.saved[0]);
  assert.equal(f.kept.get("gs_nudge_day"), "2026-12-11:1");
});

test("show mode draws the chosen slot", async () => {
  const f = deps();
  const out = await nudgeWatch(input({ mode: "show" }), f.d);
  assert.deepEqual(out.showSlot, { from: "2026-12-11T13:30:00+05:30", to: "2026-12-11T14:00:00+05:30" });
  assert.equal(f.saved[0].chose.shown, true);
});

test("no nudge, no line", async () => {
  const f = deps({ readZone: async () => zone("open") });
  assert.deepEqual(await nudgeWatch(input({ mode: "show" }), f.d), { line: null, showSlot: null });
  assert.equal(f.saved.length, 0);
  assert.equal(f.kept.has("gs_nudge_day"), false);
});

test("failures never throw", async () => {
  const a = deps({ readZone: async () => null });
  assert.deepEqual(await nudgeWatch(input(), a.d), { line: null, showSlot: null });
  assert.equal(a.saved.length, 0);
  const b = deps({ save: async () => { throw new Error("down"); } });
  const out = await nudgeWatch(input(), b.d);
  assert.equal(out.showSlot, null);
  assert.equal(out.line?.kind, "nudge");
});

test("once a day per phone", async () => {
  const a = deps({ day: "2026-12-11:1" });
  const out = await nudgeWatch(input({ mode: "show" }), a.d);
  assert.deepEqual(out, { line: null, showSlot: null });
  assert.equal(a.saved.length, 0);
  const b = deps({ day: "2026-12-10:1" });
  await nudgeWatch(input(), b.d);
  assert.equal((b.saved[0].seen as { shownToday: number }).shownToday, 0);
  assert.equal(b.kept.get("gs_nudge_day"), "2026-12-11:1");
});
