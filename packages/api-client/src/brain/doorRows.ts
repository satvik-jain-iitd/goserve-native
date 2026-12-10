// A3-S12: read the door rows for the admin, from door_rows_v1 (A3-S17, docs/ai-plan/sql/A3/003_door_rows_v1.sql).
// No function yet (PGRST202), any error, or a throw: null. The rpc shape copies fetchDoorMethods (../live.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DoorRow } from "@goserve/brain";
import { getClient } from "../live";

type DoorRowRaw = { order_id: string; customer_key: string; pin_lat: number | null; pin_lng: number | null; fixes: unknown; arriving_at: string | null; delivered_at: string };

/** One server row as a DoorRow. Only fixes that are objects stay; brain skips bad ones later. */
export const doorRowOf = (r: DoorRowRaw): DoorRow => ({
  orderId: r.order_id,
  customerKey: r.customer_key,
  pin: r.pin_lat === null || r.pin_lng === null ? null : { lat: r.pin_lat, lng: r.pin_lng },
  fixes: Array.isArray(r.fixes) ? r.fixes.filter((f) => f !== null && typeof f === "object") : [],
  arrivingAt: r.arriving_at,
  deliveredAt: r.delivered_at,
});

export async function listDoorRows(from: string, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<DoorRow[] | null> {
  try {
    const { data, error } = await c.rpc("door_rows_v1", { p_from: from });
    if (error || !Array.isArray(data)) return null;
    return data.map(doorRowOf);
  } catch { return null; }
}
