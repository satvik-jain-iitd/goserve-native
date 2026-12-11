// A6-S16: check one order in shadow: read its signals (A6-S13), run the rule (A6-S04) and the action (A6-S05),
// and make its diary line (A6-S07) with a stable id (F2-S03). It does not save; the caller saves with saveDecisionLine.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  diaryLineId, riskActionOf, riskLineOf, riskRule, RISK_ACTION_PARAMS, RISK_RULE_PARAMS,
  type DecisionLine, type RiskActionParams, type RiskRuleParams,
} from "@goserve/brain";
import { readRiskSignals } from "./riskSignals";

export async function checkOrderRisk(
  q: { orderId: string; kitchenId: string; at: string },
  c?: Pick<SupabaseClient, "rpc">,
  params: { rule: RiskRuleParams; action: RiskActionParams } = { rule: RISK_RULE_PARAMS, action: RISK_ACTION_PARAMS },
): Promise<DecisionLine | null> {
  const id = diaryLineId("risk", q.at, { orderId: q.orderId });
  if (typeof id !== "string") return null;
  const signals = await readRiskSignals(q.orderId, c);
  if (!signals) return null;
  const seen = { ...signals, now: q.at };
  const decision = riskRule(seen, params.rule);
  const line = riskLineOf({ id, orderId: q.orderId, kitchenId: q.kitchenId, seen, decision, action: riskActionOf(decision.chose.level, params.action) });
  return "refused" in line ? null : line;
}
