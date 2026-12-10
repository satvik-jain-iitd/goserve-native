// 7-S11: read the live rush state of one kitchen (zone_state). Web 0032_dispatch_batch.sql:16-26 (d7bd1305): policy zone_read
// lets anon and authenticated read it today. No row, an error, a throw or a state the rule does not know: null.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { NudgeZone } from "@goserve/brain";
import { getClient } from "../live";

type Row = { kitchen_id: string; state: string; waiting: number; riders: number; updated_at: string };
const STATES: readonly string[] = ["open", "slow", "closed"];

export async function readZoneState(kitchenId: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<NudgeZone | null> {
  try {
    const { data, error } = await c.from("zone_state").select("kitchen_id, state, waiting, riders, updated_at").eq("kitchen_id", kitchenId).maybeSingle();
    if (error || !data) return null;
    const r = data as Row;
    if (!STATES.includes(r.state)) return null;
    return { kitchenId: r.kitchen_id, state: r.state as NudgeZone["state"], waiting: r.waiting, riders: r.riders, updatedAt: r.updated_at };
  } catch {
    return null;
  }
}
