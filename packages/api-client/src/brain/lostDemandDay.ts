// A1-S13: one kitchen's lost-demand lines for one India day, through lost_demand_day_v1 (docs/ai-plan/sql/A1/003; admins only).
// `who` is the server's short code, never a login id. A row lostDemandLine (A1-S01) refuses is left out. Null on any error.
import type { SupabaseClient } from "@supabase/supabase-js";
import { lostDemandLine, type IstDay, type LostDemandLine } from "@goserve/brain";
import { getClient } from "../live";

type Row = { id: unknown; kind: unknown; stage: unknown; kitchen_id: unknown; dishes: unknown; pin: unknown; at: unknown; who: unknown };

export async function readLostDemandDay(day: IstDay, kitchenId: string | null, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<LostDemandLine[] | null> {
  try {
    const { data, error } = await c.rpc("lost_demand_day_v1", { p_day: day, p_kitchen: kitchenId });
    if (error || !Array.isArray(data)) return null;
    const out: LostDemandLine[] = [];
    for (const r of data as Row[]) {
      const l = lostDemandLine({ id: String(r.id), kind: r.kind, stage: r.stage, kitchenId: r.kitchen_id, dishes: r.dishes, pin: r.pin, at: r.at, who: r.who });
      if (!("refused" in l)) out.push(l);
    }
    return out;
  } catch {
    return null;
  }
}
