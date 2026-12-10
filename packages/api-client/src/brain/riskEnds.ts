// Epic A6 (A6-S17): how checked orders ended, for the shadow risk score. Never a name, phone or address.
// Web: orders.cancel_reason written by rider_refused (supabase/migrations/20261124170000_payment_state_consistent.sql:14);
// money_due_reason (20261124230000_money_not_collected.sql). A2's picked code (A2-S17) may later replace cancel_reason as stopCode.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

/** Same fields as brain's RiskEnd (A6-S06). */
export type RiskEndRead = { status: string; stopCode: string | null; moneyDueReason: string | null };

type Row = { id: string; status: string; cancel_reason: string | null; money_due_reason: string | null };

export async function readRiskEnds(orderIds: readonly string[], c: Pick<SupabaseClient, "from"> = getClient()): Promise<Record<string, RiskEndRead> | null> {
  if (orderIds.length === 0) return {};
  try {
    // ponytail: one page (the server's 1000-row cap); page it when a week checks more orders than that.
    const r = await c.from("orders").select("id,status,cancel_reason,money_due_reason").in("id", [...orderIds]);
    if (r.error || !Array.isArray(r.data)) return null;
    const out: Record<string, RiskEndRead> = {};
    for (const o of r.data as Row[]) out[o.id] = { status: o.status, stopCode: o.cancel_reason ?? null, moneyDueReason: o.money_due_reason ?? null };
    return out;
  } catch {
    return null;
  }
}
