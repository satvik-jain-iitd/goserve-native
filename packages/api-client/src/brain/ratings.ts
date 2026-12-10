// A5-S12: the Food and Rider stars of a delivered order. Port of web lib/rating.ts readRating and saveRating (d7bd1305), but it never
// throws: a read that fails is null, a save that fails is false. Who rates is read from the token by the database.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

export type RateField = "food" | "rider";
export type MyRating = { food: number | null; rider: number | null; hasRider: boolean };

/** The saved stars; no rating yet gives empty stars (as web's card starts); null on any error. */
export async function readMyRating(orderId: string, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<MyRating | null> {
  try {
    const { data, error } = await c.rpc("my_order_rating_v1", { p_order: orderId });
    if (error) return null;
    const r = data as { food: number | null; rider: number | null; has_rider: boolean } | null;
    return r ? { food: r.food, rider: r.rider, hasRider: r.has_rider } : { food: null, rider: null, hasRider: true };
  } catch {
    return null;
  }
}

/** True only when the server says ok; a refusal, an error or no network is false (the tap saver puts the stars back). */
export async function saveMyRating(orderId: string, field: RateField, score: number, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<boolean> {
  try {
    const { data, error } = await c.rpc("rate_my_order_v1", { p_order: orderId, p_field: field, p_score: score });
    return !error && (data as { ok?: boolean } | null)?.ok === true;
  } catch {
    return false;
  }
}
