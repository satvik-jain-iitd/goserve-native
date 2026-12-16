// 7-S11: read the live rush state of one kitchen. 7-S31: from zone_rush_v1 (docs/ai-plan/sql/7/005_zone_rush_v1.sql), which counts
// in per_order mode too; the zone_state table is written only in batch mode (web 0032_dispatch_batch.sql, d7bd1305).
// anon and authenticated may call it, as policy zone_read. No row, an error, a throw or a state the rule does not know: null.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { NudgeZone } from "@goserve/brain";
import { getClient } from "../live";

type Row = { kitchen_id: string; state: string; waiting: number; riders: number; updated_at: string };
const STATES: readonly string[] = ["open", "slow", "closed"];

export async function readZoneState(kitchenId: string, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<NudgeZone | null> {
  try {
    const { data, error } = await c.rpc("zone_rush_v1", { p_kitchen: kitchenId });
    const r = (Array.isArray(data) ? data[0] : null) as Row | null;
    if (error || !r || !STATES.includes(r.state)) return null;
    return { kitchenId: r.kitchen_id, state: r.state as NudgeZone["state"], waiting: Number(r.waiting), riders: Number(r.riders), updatedAt: r.updated_at };
  } catch {
    return null;
  }
}
