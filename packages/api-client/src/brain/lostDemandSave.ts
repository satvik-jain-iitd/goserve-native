// A1-S12: save one lost-demand line through lost_demand_add_v1 (docs/ai-plan/sql/A1/002). Never throws: true or null.
// No user id and no time is sent; the server takes both from the login and its clock.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LostDemandAsk } from "@goserve/brain";
import { getClient } from "../live";

export async function saveLostDemand(ask: LostDemandAsk, c?: Pick<SupabaseClient, "rpc">): Promise<true | null> {
  try {
    // getClient inside the try: an app with no server set up gets null, not a throw.
    const { data, error } = await (c ?? getClient()).rpc("lost_demand_add_v1", { p_kind: ask.kind, p_stage: ask.stage, p_kitchen: ask.kitchenId, p_dishes: ask.dishes, p_pin: ask.pin });
    return !error && (data as { ok?: boolean } | null)?.ok === true ? true : null;
  } catch {
    return null;
  }
}
