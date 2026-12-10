// F5-S12: read every input of the morning brief in one call. The readers are passed in, so the screen knows no table.
// Each read that throws or fails is null, and one missing table never breaks the page (architecture.md 3.2). Never throws.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  BRIEF_PARAMS, DECISION_KINDS, addDays, briefWeekBefore, seatOf,
  type BriefHealth, type BriefInputs, type DecisionLine, type HealthRun, type HealthSummary, type IstDay, type OrderRow, type SeatRow,
} from "@goserve/brain";

export type BriefClient = Pick<SupabaseClient, "from" | "rpc">;
export type BriefReaders = {
  notebook(day: IstDay, c?: BriefClient): Promise<OrderRow[] | null>;
  healthRun(day: IstDay, c?: BriefClient): Promise<HealthRun | null>;
  healthLive(day: IstDay, c?: BriefClient): Promise<{ summary: HealthSummary } | null>;
  diary(days: IstDay[], c?: BriefClient): Promise<DecisionLine[] | null>;
  kitchenNames(c?: BriefClient): Promise<Record<string, string> | null>;
  seats(kitchenId: string, c?: BriefClient): Promise<SeatRow[] | null>;
  extraCameIn(day: IstDay, c?: BriefClient): Promise<string[]>;
};

const safe = async <T>(f: () => Promise<T>): Promise<T | null> => {
  try {
    return (await f()) ?? null;
  } catch {
    return null;
  }
};

export async function readBriefInputs(day: IstDay, r: BriefReaders, c?: BriefClient): Promise<BriefInputs> {
  const [rows, weekBefore, run, lines, kitchenNames] = await Promise.all([
    safe(() => r.notebook(day, c)), safe(() => r.notebook(briefWeekBefore(day), c)), safe(() => r.healthRun(day, c)),
    safe(() => r.diary([day], c)), safe(() => r.kitchenNames(c)),
  ]);
  let health: BriefHealth | null = run ? { source: "night", run } : null;
  if (!health) {
    const live = await safe(() => r.healthLive(day, c));
    health = live ? { source: "live", summary: live.summary } : null;
  }
  const kitchens = [...new Set((rows ?? []).map((x) => x.kitchenId))];
  const perKitchen = await Promise.all(kitchens.map((k) => safe(() => r.seats(k, c))));
  const seats = kitchens.length && perKitchen.every((s) => s === null) ? null : perKitchen.flatMap((s) => s ?? []);
  const watching = seats !== null && kitchens.some((k) => DECISION_KINDS.some((kind) => seatOf(seats, kind, k).mode !== "off"));
  const modelDays = Array.from({ length: BRIEF_PARAMS.modelDays }, (_, i) => addDays(day, i + 1 - BRIEF_PARAMS.modelDays));
  const modelLines = watching ? await safe(() => r.diary(modelDays, c)) : null;
  const extraCameIn = (await safe(() => r.extraCameIn(day, c))) ?? [];
  return { day, rows, weekBefore, kitchenNames, health, lines, seats, modelLines, extraCameIn };
}
