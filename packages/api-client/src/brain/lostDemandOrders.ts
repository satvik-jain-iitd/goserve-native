// A1-S23: one India day of orders in the small shape the recovered mark needs (A1-S04), through lost_demand_orders_day_v1
// (docs/ai-plan/sql/A1/004; admins only). `who` is the same short code as lost_demand_day_v1. Null on any error.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { IstDay, LostDemandOrder } from "@goserve/brain";
import { getClient } from "../live";

type Row = { who: unknown; kitchen_id: unknown; at: unknown; dish_ids: unknown };

export async function readLostDemandOrders(day: IstDay, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<LostDemandOrder[] | null> {
  try {
    const { data, error } = await c.rpc("lost_demand_orders_day_v1", { p_day: day });
    if (error || !Array.isArray(data)) return null;
    return (data as Row[])
      .filter((r) => typeof r.who === "string" && r.who !== "")
      .map((r) => ({ who: r.who as string, kitchenId: r.kitchen_id as string, at: r.at as string, dishIds: Array.isArray(r.dish_ids) ? (r.dish_ids as string[]) : [] }));
  } catch {
    return null;
  }
}
