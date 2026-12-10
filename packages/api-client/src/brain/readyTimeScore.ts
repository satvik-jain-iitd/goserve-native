// Epic 2 (2-S14): one call gives a kitchen's ready-time score and its plain line, for the scorecard (F4) and the morning page (F5).
// Web: packages/api-client/src/live.ts:180-186 (kitchenNamesOf: a failed read is null).
import type { SupabaseClient } from "@supabase/supabase-js";
import { READY_TIME_PARAMS, readyTimeGate, readyTimeReplay, readyTimeScore, type ReadyTimeParams, type ReadyTimeScore } from "@goserve/brain";
import { getClient } from "../live";
import { readReadyTimeHistory } from "./readyTimeHistory";

export type ReadyTimeKitchenScore = { kitchenName: string; all: ReadyTimeScore; rule: ReadyTimeScore; median: ReadyTimeScore; line: string; pass: boolean };

/** `all` is the rule on every order; `rule` and `median` are scored on the same orders only: those the median guessed. */
export async function readReadyTimeScore(kitchenId: string, since: string, c: Pick<SupabaseClient, "from"> = getClient(), params: ReadyTimeParams = READY_TIME_PARAMS): Promise<ReadyTimeKitchenScore | null> {
  try {
    const k = await c.from("kitchens").select("id, name, prep_minutes").eq("id", kitchenId);
    const row = Array.isArray(k.data) ? (k.data[0] as { name: string; prep_minutes: number } | undefined) : undefined;
    if (k.error || !row) return null;
    const history = await readReadyTimeHistory(kitchenId, since, c);
    if (history === null) return null;
    const rows = readyTimeReplay(history, kitchenId, row.prep_minutes, params);
    const all = readyTimeScore(rows.map((r) => r.ruleResult), params);
    const both = rows.filter((r) => r.medianResult !== null);
    const rule = readyTimeScore(both.map((r) => r.ruleResult), params);
    const median = readyTimeScore(both.map((r) => r.medianResult!), params);
    const gate = all.n === 0 ? { pass: false, line: "No finished orders yet." } : readyTimeGate(row.name, rule, median, params);
    return { kitchenName: row.name, all, rule, median, ...gate };
  } catch {
    return null;
  }
}
