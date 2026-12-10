// F2-S11: an old decision_log row, read as a diary line of kind rider_choice. The row is mapped, not moved.
// Web origin/main d7bd1305: the row is built in decide_rider_rules_v2 (supabase/migrations/20261108200000_decide_rules.sql)
// and in ops/n8n/order/code/decide_result.js:17-24 (the jev object: pick, confidence, model, ms).
// decision.result is never read: the server always writes null. The outcome comes from diaryFill (F2-S10).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DecisionLine } from "@goserve/brain";
import { getClient } from "../live";

export type DecisionLogRow = { id: number; kitchen_id: string | null; order_id: string | null; created_at: string; decision: unknown };

/** Every old row says params_version 1, so the version is not trusted. */
export const DECISION_LOG_RULE_VERSION = "rider_rules_v2@unknown";

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

export function fromDecisionLog(row: DecisionLogRow): DecisionLine | null {
  const d = row.decision;
  if (!isObj(d)) return null;
  const line: DecisionLine = {
    id: `decision_log:${row.id}`,
    kind: "rider_choice",
    at: row.created_at,
    seen: { ...(isObj(d.state) ? d.state : {}), options: d.options },
    ruleVersion: DECISION_LOG_RULE_VERSION,
    chose: { riderId: d.chosen_pick, by: d.chosen_by, chance: d.chosen_chance },
  };
  if (row.order_id) line.orderId = row.order_id;
  if (row.kitchen_id) line.kitchenId = row.kitchen_id;
  if (isObj(d.jev)) {
    const j = d.jev;
    line.shadow = {
      adviser: "jev",
      version: typeof j.model === "string" && j.model ? j.model : "unknown",
      chose: { riderId: j.pick, confidence: j.confidence },
      ms: typeof j.ms === "number" ? j.ms : 0,
    };
  }
  return line;
}

const DECISION_LOG_COLS = "id, kitchen_id, order_id, created_at, decision";

/** F2-S12: the old rider-choice rows, newest first, as diary lines. Null when the read fails (a rider may not read them). */
export async function readDecisionLog(
  o: { kitchenId?: string; since?: string; limit?: number } = {},
  c: Pick<SupabaseClient, "from"> = getClient(),
): Promise<DecisionLine[] | null> {
  try {
    let q = c.from("decision_log").select(DECISION_LOG_COLS);
    if (o.kitchenId) q = q.eq("kitchen_id", o.kitchenId);
    if (o.since) q = q.gte("created_at", o.since);
    const { data, error } = await q.order("created_at", { ascending: false }).limit(o.limit ?? 50);
    if (error || !Array.isArray(data)) return null;
    return (data as DecisionLogRow[]).map(fromDecisionLog).filter((l): l is DecisionLine => l !== null);
  } catch {
    return null;
  }
}
