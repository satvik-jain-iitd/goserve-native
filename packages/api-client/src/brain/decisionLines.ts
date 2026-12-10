// F2-S15: save a diary line through the server function save_decision_line_v1 (proposal F2-S23, not applied yet).
// A line that fails diaryCheck or diaryGuard is never sent. A fault gives null and never throws,
// so the caller goes on to its next step. The server keeps one row per id, so a retry is safe.
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, diaryCheck, diaryGuard, type DecisionKind, type DecisionLine, type IstDay } from "@goserve/brain";
import { getClient } from "../live";

export type DecisionLineRow = {
  id: string; kind: string; at: string; order_id: string | null; kitchen_id: string | null; seen: unknown;
  rule_version: string; chose: unknown; shadow: unknown; outcome: unknown; outcome_at: string | null;
};

export function rowOfLine(line: DecisionLine): DecisionLineRow {
  return {
    id: line.id, kind: line.kind, at: line.at, order_id: line.orderId ?? null, kitchen_id: line.kitchenId ?? null,
    seen: line.seen, rule_version: line.ruleVersion, chose: line.chose, shadow: line.shadow ?? null,
    outcome: line.outcome ?? null, outcome_at: line.outcomeAt ?? null,
  };
}

export async function saveDecisionLine(line: DecisionLine, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<string | { refused: string[] } | null> {
  const problems = [...diaryCheck(line), ...diaryGuard(line)];
  if (problems.length) return { refused: problems };
  try {
    const { data, error } = await c.rpc("save_decision_line_v1", { p_line: rowOfLine(line) });
    return !error && typeof data === "string" ? data : null;
  } catch {
    return null;
  }
}

// F2-S24: read the lines of one India day from the table decision_lines (proposal F2-S16). Null fields are left out.
export const DECISION_LINE_COLS = "id, kind, at, order_id, kitchen_id, seen, rule_version, chose, shadow, outcome, outcome_at";

export function lineOfRow(r: DecisionLineRow): DecisionLine {
  const line: DecisionLine = {
    id: r.id, kind: r.kind as DecisionKind, at: r.at,
    seen: r.seen as Record<string, unknown>, ruleVersion: r.rule_version, chose: r.chose as Record<string, unknown>,
  };
  if (r.order_id !== null) line.orderId = r.order_id;
  if (r.kitchen_id !== null) line.kitchenId = r.kitchen_id;
  if (r.shadow !== null) line.shadow = r.shadow as DecisionLine["shadow"];
  if (r.outcome !== null) line.outcome = r.outcome as Record<string, unknown>;
  if (r.outcome_at !== null) line.outcomeAt = r.outcome_at;
  return line;
}

/** Null when the read fails or the table is not there yet; an empty day is an empty list. */
export async function readDecisionLines(day: IstDay, c: Pick<SupabaseClient, "from"> = getClient()): Promise<DecisionLine[] | null> {
  try {
    const { data, error } = await c.from("decision_lines").select(DECISION_LINE_COLS)
      .gte("at", `${day}T00:00:00+05:30`).lt("at", `${addDays(day, 1)}T00:00:00+05:30`).order("at", { ascending: false });
    if (error || !Array.isArray(data)) return null;
    return (data as DecisionLineRow[]).map(lineOfRow);
  } catch {
    return null;
  }
}
