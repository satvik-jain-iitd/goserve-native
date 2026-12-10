// Epic 6 (6-S18): read the cost history of every dish (6-S06 proposal table dish_costs), oldest first.
// A kitchen member gets no rows from the server: that is an empty list. Null when the read fails or the table does not exist yet.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DishCost } from "@goserve/brain";
import { getClient } from "../live";

type DishCostRow = { dish_id: string; cost_paise: number; from_day: string; saved_at: string };

export async function readDishCosts(c: Pick<SupabaseClient, "from"> = getClient()): Promise<DishCost[] | null> {
  try {
    const { data, error } = await c.from("dish_costs").select("dish_id, cost_paise, from_day, saved_at")
      .order("from_day", { ascending: true }).order("saved_at", { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return (data as DishCostRow[]).map((r) => ({ dishId: r.dish_id, costPaise: r.cost_paise, fromDay: r.from_day, savedAt: r.saved_at }));
  } catch {
    return null;
  }
}
