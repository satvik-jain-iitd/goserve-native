// 9-S18: read and add the owner's candidate kitchen sites (docs/ai-plan/sql/9/003, 9-S23; admins only).
// Null when the function is missing, the caller is not an admin, the server refuses, or any error.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { NextKitchenPlace } from "@goserve/brain";
import { getClient } from "../live";

type Row = { id: string; name: string; lat: number; lng: number; rent_paise: number };

export async function readCandidatePlaces(c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<NextKitchenPlace[] | null> {
  try {
    const { data, error } = await c.rpc("candidate_places_v1");
    if (error || !Array.isArray(data)) return null;
    return (data as Row[]).map((r) => ({ id: r.id, name: r.name, lat: r.lat, lng: r.lng, rentPaise: r.rent_paise }));
  } catch {
    return null;
  }
}

export async function addCandidatePlace(x: { name: string; lat: number; lng: number; rentRupees: number; note?: string }, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<true | null> {
  try {
    const { data, error } = await c.rpc("candidate_place_add_v1", { p_name: x.name, p_lat: x.lat, p_lng: x.lng, p_rent_paise: Math.round(x.rentRupees * 100), p_note: x.note ?? null });
    return !error && (data as { ok?: boolean } | null)?.ok === true ? true : null;
  } catch {
    return null;
  }
}
