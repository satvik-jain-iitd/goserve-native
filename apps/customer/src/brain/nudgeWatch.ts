// 7-S15: one call judges a checkout, keeps the nudge line and says what to draw. The screen stays a thin shell.
// Watch mode saves a line with shown false and draws nothing; show mode draws the slot the rule chose.
// Nothing here throws: a failed read is no nudge, a failed save still answers. The phone keeps how many nudges it judged
// today under `gs_nudge_day` as '<India day>:<count>' (store pattern of apps/customer/src/lib/alertsAsked.ts).
import {
  NUDGE_PARAMS, diaryLineId, isDiaryRefused, istDayOf, nudge, nudgeIstMinute, nudgeLine, nudgeRush, nudgeSlotLoad, nudgeSlots,
  type DecisionLine, type IsoTime, type NudgeHours, type NudgeParams, type NudgeSeen, type NudgeSlot, type NudgeZone,
} from "@goserve/brain";

export type NudgeWatchDeps = {
  readZone(kitchenId: string): Promise<NudgeZone | null>;
  readBooked(kitchenId: string): Promise<Record<string, number> | null>;
  forecastByHour: Record<number, number> | null;
  save(line: DecisionLine): Promise<boolean>;
  store: { getItem(k: string): string | null; setItem(k: string, v: string): void };
};
export type NudgeWatchInput = { kitchenId: string; now: IsoTime; hours: NudgeHours; cartForNow: boolean; mode: "watch" | "show" };

const DAY_KEY = "gs_nudge_day";
const NONE = { line: null, showSlot: null };

function countToday(store: NudgeWatchDeps["store"], day: string): number {
  try {
    const [d, n] = (store.getItem(DAY_KEY) ?? "").split(":");
    return d === day && Number(n) > 0 ? Number(n) : 0;
  } catch {
    return 0;
  }
}

export async function nudgeWatch(input: NudgeWatchInput, deps: NudgeWatchDeps, params: NudgeParams = NUDGE_PARAMS): Promise<{ line: DecisionLine | null; showSlot: NudgeSlot | null }> {
  const { kitchenId, now, hours, cartForNow, mode } = input;
  let zone: NudgeZone | null, booked: Record<string, number> | null;
  try {
    [zone, booked] = await Promise.all([deps.readZone(kitchenId), deps.readBooked(kitchenId)]);
  } catch {
    return NONE;
  }
  if (!zone) return NONE;
  const day = istDayOf(now);
  const shownToday = countToday(deps.store, day);
  const free = nudgeSlots(now, hours, params);
  const slots = free.map((s) => ({ ...s, room: nudgeSlotLoad(booked?.[s.from] ?? 0, deps.forecastByHour?.[Math.floor(nudgeIstMinute(s.from) / 60)] ?? null, params).room }));
  const seen: NudgeSeen = { now, kitchenId, rush: nudgeRush(zone, now, params), cartForNow, shownToday, slots };
  const d = nudge(seen, params);
  if (!d.chose.show) return NONE;
  const id = diaryLineId("nudge", now, { kitchenId });
  if (isDiaryRefused(id)) return NONE;
  const line = nudgeLine(id, seen, d, mode === "show");
  if (isDiaryRefused(line)) return NONE;
  try { await deps.save(line); } catch { /* the line is still the answer; the diary misses one row */ }
  try { deps.store.setItem(DAY_KEY, `${day}:${shownToday + 1}`); } catch { /* judged again next checkout */ }
  const pick = free.find((s) => s.from === d.chose.slotFrom) ?? null;
  return { line, showSlot: mode === "show" ? pick : null };
}
