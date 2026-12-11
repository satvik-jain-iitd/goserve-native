// A5-S14: one kitchen's delivered orders with their stars and tags, for the week summary (A5-S05).
// Function: docs/ai-plan/sql/A5/004_kitchen_week_ratings_v1.sql. The mapper picks six fields by name, so a session id,
// a comment or any person's data never passes through. A failed call is null (architecture 3.2); never throws.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

/** Fits RatingWeekRow of @goserve/brain (A5-S05). */
export type KitchenRatingRow = { orderId: string; deliveredAt: string; foodScore: number | null; riderScore: number | null; foodTags: string[]; riderTags: string[] };

type Row = { order_id: string; delivered_at: string; food_score: number | null; rider_score: number | null; food_tags: string[] | null; rider_tags: string[] | null };

export async function readKitchenRatings(q: { kitchenId: string; from: string; to: string }, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<KitchenRatingRow[] | null> {
  try {
    const { data, error } = await c.rpc("kitchen_week_ratings_v1", { p_kitchen: q.kitchenId, p_from: q.from, p_to: q.to });
    if (error || !Array.isArray(data)) return null;
    return (data as Row[]).map((r) => ({
      orderId: r.order_id, deliveredAt: r.delivered_at, foodScore: r.food_score ?? null, riderScore: r.rider_score ?? null,
      foodTags: r.food_tags ?? [], riderTags: r.rider_tags ?? [],
    }));
  } catch {
    return null;
  }
}
