// F2-S15: save a diary line through the server function save_decision_line_v1 (proposal F2-S23, not applied yet).
// A line that fails diaryCheck or diaryGuard is never sent. A fault gives null and never throws,
// so the caller goes on to its next step. The server keeps one row per id, so a retry is safe.
import type { SupabaseClient } from "@supabase/supabase-js";
import { diaryCheck, diaryGuard, type DecisionLine } from "@goserve/brain";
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
