// 11-S12: a kitchen's rated orders with their dish ids, through menu_ratings_read_v1 (11-S11 proposal, admin only).
// Until that function is on the server the read answers null. No session or customer key is ever passed on.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { IsoTime } from "@goserve/brain";
import { getClient } from "../live";

// The same shape as MenuRatingRow in packages/brain/src/menuRatingsSpread.ts (11-S20). Swap for
// `import type { MenuRatingRow } from "@goserve/brain"` once that file is on the brain index.
type MenuRatingRow = { orderId: string; kitchenId: string; ratedAt: IsoTime; foodScore: number; comment: string | null; dishIds: string[] };
type Row = { order_id: string; kitchen_id: string; rated_at: IsoTime; food_score: number; comment?: string | null; dish_ids?: unknown };

/** A new object per row with exactly six keys; dishIds is [] when dish_ids is not a list. */
const menuRatingRowOf = (r: Row): MenuRatingRow => ({
  orderId: r.order_id, kitchenId: r.kitchen_id, ratedAt: r.rated_at, foodScore: r.food_score,
  comment: r.comment ?? null, dishIds: Array.isArray(r.dish_ids) ? r.dish_ids.map(String) : [],
});

export async function readMenuRatings(q: { kitchenId: string; from: IsoTime; to: IsoTime }, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<MenuRatingRow[] | null> {
  try {
    const { data, error } = await c.rpc("menu_ratings_read_v1", { p_kitchen: q.kitchenId, p_from: q.from, p_to: q.to });
    if (error || !Array.isArray(data)) return null;
    return (data as Row[]).map(menuRatingRowOf);
  } catch {
    return null;
  }
}
