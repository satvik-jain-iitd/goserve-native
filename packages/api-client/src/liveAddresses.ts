// The customer's saved addresses on the test server. Port of web lib/addresses.ts at 62d2cf4 (the addresses table, row level
// security: a customer reads and changes only their own; story 1421 house and landmark; story 1051 the point only when moved;
// story 1608 the "here" distance from the server).
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "./live";

export type SavedAddress = { id: string; label: string; address: string; pin: string; lat: number | null; lng: number | null; last_used_at: string; house?: string | null; landmark?: string | null };
export type NewAddress = { label: string; address: string; pin: string; lat?: number | null; lng?: number | null; house?: string; landmark?: string };
type Client = Pick<SupabaseClient, "from" | "rpc">;
export const NEAR_M = 100;
const COLS = "id, label, address, pin_code, lat, lng, last_used_at, house, landmark";
type Row = { id: string; label: string; address: string; pin_code: string; lat: number | null; lng: number | null; last_used_at: string; house?: string | null; landmark?: string | null };
const fromRow = (r: Row): SavedAddress => ({ id: r.id, label: r.label, address: r.address, pin: r.pin_code, lat: r.lat, lng: r.lng, last_used_at: r.last_used_at, house: r.house ?? null, landmark: r.landmark ?? null });
const parts = (a: { house?: string; landmark?: string }) => (a.house === undefined ? {} : { house: a.house.trim() || null, landmark: a.landmark?.trim() || null });

/** How near the phone must be to a saved address for it to be "here" (the setting address_near_m). */
export async function nearM(c: Client = getClient()): Promise<number> {
  try { const { data } = await c.rpc("address_near_m"); return typeof data === "number" && data > 0 ? data : NEAR_M; } catch { return NEAR_M; }
}
/** Null when it could not be read (the list on the phone stays). */
export async function listAddresses(c: Client = getClient()): Promise<SavedAddress[] | null> {
  const { data, error } = await c.from("addresses").select(COLS).order("last_used_at", { ascending: false });
  return error ? null : ((data ?? []) as Row[]).map(fromRow);
}
export async function addAddress(a: NewAddress, c: Client = getClient()): Promise<SavedAddress | null> {
  const { data, error } = await c.from("addresses").insert({ label: a.label.trim(), address: a.address.trim(), pin_code: a.pin, lat: a.lat ?? null, lng: a.lng ?? null, ...parts(a) }).select(COLS).single();
  return error || !data ? null : fromRow(data as Row);
}
export async function editAddress(id: string, a: NewAddress, c: Client = getClient()): Promise<boolean> {
  const moved = a.lat != null && a.lng != null ? { lat: a.lat, lng: a.lng } : {};
  return !(await c.from("addresses").update({ label: a.label.trim(), address: a.address.trim(), pin_code: a.pin, ...moved, ...parts(a) }).eq("id", id)).error;
}
export async function removeAddress(id: string, c: Client = getClient()): Promise<boolean> {
  return !(await c.from("addresses").delete().eq("id", id)).error;
}
export async function touchAddress(id: string, c: Client = getClient()): Promise<void> {
  await c.from("addresses").update({ last_used_at: new Date().toISOString() }).eq("id", id);
}

/** S27a, web App.tsx 377-381 (d7bd130, story 1049, 1129): "Tell me when you come here", stored once per person and pin
 *  (area_request_add_v2, needs only the login, no push). The offer comes back only when the server stored one (above 0). */
export type AreaAsk = { ok: true; offerPaise: number | null } | { ok: false; line: string };
export async function areaRequest(pin: string, at: { lat: number; lng: number } | null, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<AreaAsk> {
  try {
    const { data, error } = await c.rpc("area_request_add_v2", { p_pin: pin, p_lat: at?.lat ?? null, p_lng: at?.lng ?? null });
    const ans = data as { ok?: boolean; message?: string; offer_paise?: number } | null;
    if (!error && ans?.ok) return { ok: true, offerPaise: ans.offer_paise && ans.offer_paise > 0 ? ans.offer_paise : null };
    return { ok: false, line: ans?.message ?? "Could not set that up. Try again." };
  } catch { return { ok: false, line: "Could not set that up. Try again." }; }
}
