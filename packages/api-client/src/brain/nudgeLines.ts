// 7-S12: save one nudge line through its own narrow door, save_nudge_line_v1 (proposal 7-S22, not applied yet): a customer
// phone may not use F2's save_decision_line_v1. Only kind nudge, and only a line F2's check and guard pass. True only when the
// server answers the line's id. Never throws, so placing the order goes on. The server keeps one row per id: a retry is safe.
import type { SupabaseClient } from "@supabase/supabase-js";
import { diaryCheck, diaryGuard, type DecisionLine } from "@goserve/brain";
import { getClient } from "../live";
import { rowOfLine } from "./decisionLines";

export async function saveNudgeLine(line: DecisionLine, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<boolean> {
  if (line.kind !== "nudge" || diaryCheck(line).length || diaryGuard(line).length) return false;
  try {
    const { data, error } = await c.rpc("save_nudge_line_v1", { p_line: rowOfLine(line) });
    return !error && data === line.id;
  } catch {
    return false;
  }
}
