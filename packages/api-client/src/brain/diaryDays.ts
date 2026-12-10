// F5-S19: the diary lines of some India days, from the new table (F2-S24) and the old rider log (F2-S12) together,
// so the rider choice counts before decision_lines exists. Never throws; null only when every read gave no answer.
import type { SupabaseClient } from "@supabase/supabase-js";
import { istDayOf, type DecisionLine, type IstDay } from "@goserve/brain";
import { getClient } from "../live";
import { readDecisionLines } from "./decisionLines";
import { readDecisionLog } from "./decisionLog";

// ponytail: limit 2000 rows of the old log; a busy city needs paging.
const DIARY_DAYS_OLD_LIMIT = 2000;

export async function readDiaryDays(days: IstDay[], c: Pick<SupabaseClient, "from"> = getClient()): Promise<DecisionLine[] | null> {
  if (days.length === 0) return [];
  try {
    const first = [...days].sort()[0];
    const [news, old] = await Promise.all([
      Promise.all(days.map((d) => readDecisionLines(d, c))),
      readDecisionLog({ since: `${first}T00:00:00+05:30`, limit: DIARY_DAYS_OLD_LIMIT }, c),
    ]);
    if (old === null && news.every((n) => n === null)) return null;
    const wanted = new Set(days);
    return [...news.flatMap((n) => n ?? []), ...(old ?? []).filter((l) => wanted.has(istDayOf(l.at)))];
  } catch {
    return null;
  }
}
