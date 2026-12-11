// A5-S13: save and read the tags of my order, beside the stars of ratings.ts (A5-S12). Functions:
// docs/ai-plan/sql/A5/002_rate_my_order_tags_v1.sql and 003_my_order_rating_v2.sql. Never throws: no function yet,
// an error or no network is null (the screen says "Not saved"); a refusal names the server's reason.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";
import type { MyRating, RateField } from "./ratings";

export type MyRatingTags = MyRating & { foodTags: string[]; riderTags: string[] };

type V2 = { food: number | null; rider: number | null; has_rider: boolean; food_tags: string[] | null; rider_tags: string[] | null };

/** No row yet gives empty stars and no tags, as readMyRating. */
export async function readMyRatingTags(orderId: string, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<MyRatingTags | null> {
  try {
    const { data, error } = await c.rpc("my_order_rating_v2", { p_order: orderId });
    if (error) return null;
    const r = data as V2 | null;
    if (!r) return { food: null, rider: null, hasRider: true, foodTags: [], riderTags: [] };
    return { food: r.food, rider: r.rider, hasRider: r.has_rider, foodTags: r.food_tags ?? [], riderTags: r.rider_tags ?? [] };
  } catch {
    return null;
  }
}

export async function saveMyRatingTags(orderId: string, field: RateField, tags: readonly string[], c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<true | null | { refused: string }> {
  try {
    const { data, error } = await c.rpc("rate_my_order_tags_v1", { p_order: orderId, p_field: field, p_tags: [...tags] });
    if (error) return null;
    const r = data as { ok?: boolean; error?: unknown } | null;
    if (r?.ok === true) return true;
    return r?.ok === false && typeof r.error === "string" ? { refused: r.error } : null;
  } catch {
    return null;
  }
}
