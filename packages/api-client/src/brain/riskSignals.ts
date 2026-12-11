// A6-S13: one order's pay-at-door risk signals through risk_signals_v1 (docs/ai-plan/sql/A6/001; admins only).
// The server sends paise; the rule reads rupees. Null on any error, a refusal, or signals the A6-S01 check refuses
// (a personal key such as phone included).
import type { SupabaseClient } from "@supabase/supabase-js";
import { riskSignalsCheck, type RiskSignals } from "@goserve/brain";
import { getClient } from "../live";

export async function readRiskSignals(orderId: string, c?: Pick<SupabaseClient, "rpc">): Promise<RiskSignals | null> {
  try {
    const { data, error } = await (c ?? getClient()).rpc("risk_signals_v1", { p_order: orderId });
    const ans = data as { ok?: boolean; signals?: Record<string, unknown> } | null;
    if (error || ans?.ok !== true || typeof ans.signals !== "object" || ans.signals === null) return null;
    const { billPaise, ...rest } = ans.signals;
    const out = { ...rest, billRs: typeof billPaise === "number" ? Math.round(billPaise / 100) : null };
    return riskSignalsCheck(out).length === 0 ? (out as RiskSignals) : null;
  } catch {
    return null;
  }
}
