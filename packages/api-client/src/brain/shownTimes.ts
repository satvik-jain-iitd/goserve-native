// F1-S13: read the shown times of some orders (table shown_times, F1-S11 proposal), in time order.
// Null when the read fails or the table does not exist yet; no ids asks nothing.
import type { SupabaseClient } from "@supabase/supabase-js";
import { shownLine, type IsoTime, type ShownLine } from "@goserve/brain";
import { getClient } from "../live";

type Row = { order_id: string; at: IsoTime; status: string; lo_min: number | null; hi_min: number | null; floor_min: number | null; late: boolean | null };

export async function readShownTimes(orderIds: readonly string[], c: Pick<SupabaseClient, "from"> = getClient()): Promise<ShownLine[] | null> {
  if (orderIds.length === 0) return [];
  try {
    const { data, error } = await c.from("shown_times").select("order_id, at, surface, status, lo_min, hi_min, floor_min, late")
      .in("order_id", [...orderIds]).order("at", { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return (data as Row[])
      .map((r) => shownLine({ order_id: r.order_id, updated_at: r.at, status: r.status, eta_lo_min: r.lo_min, eta_hi_min: r.hi_min, eta_floor_min: r.floor_min, eta_late: r.late }))
      .filter((l): l is ShownLine => l !== null);
  } catch {
    return null;
  }
}
