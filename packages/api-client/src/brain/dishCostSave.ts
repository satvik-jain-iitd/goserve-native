// Epic 6 (6-S19): save a dish cost as one new dish_costs row (6-S06 proposal). Insert only: an old cost is never changed.
// Null when the save fails or the table does not exist yet. by_user and saved_at are filled by the server.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { IstDay } from "@goserve/brain";
import { getClient } from "../live";

export async function saveDishCost(
  cost: { dishId: string; costPaise: number; fromDay: IstDay }, c: Pick<SupabaseClient, "from"> = getClient(),
): Promise<true | { error: string } | null> {
  if (!Number.isInteger(cost.costPaise) || cost.costPaise <= 0) return { error: "The cost must be more than 0." };
  try {
    const { error } = await c.from("dish_costs").insert({ dish_id: cost.dishId, cost_paise: cost.costPaise, from_day: cost.fromDay });
    return error ? null : true;
  } catch {
    return null;
  }
}
