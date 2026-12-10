// 11-S24: a customer's thumbs up or down for each dish of an order, through rate_my_dish_v1 (11-S10 proposal).
// Until that function is on the server the save answers null. No price and no person is sent.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

export type DishThumbPick = { dishId: string; liked: boolean; tag?: string | null };

/** One call per pick, in order. True when all are saved (or there is none); null at the first failure, never a throw. */
export async function saveDishThumbs(orderId: string, picks: readonly DishThumbPick[], c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<true | null> {
  try {
    for (const p of picks) {
      const { data, error } = await c.rpc("rate_my_dish_v1", { p_order: orderId, p_dish: p.dishId, p_liked: p.liked, p_tag: p.tag ?? null });
      if (error || (data as { ok?: boolean } | null)?.ok === false) return null;
    }
    return true;
  } catch {
    return null;
  }
}
