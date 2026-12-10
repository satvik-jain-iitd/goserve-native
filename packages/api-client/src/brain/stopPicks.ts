// A2-S17: read the picked reasons of the stops (table stop_reasons, proposal docs/ai-plan/sql/A2/001_stop_reason.sql).
// The newest owner fix wins, else the newest person pick. Null when the read fails or the table is not there yet
// (architecture.md 3.2 rule 8). by_user is never read. The caller joins this with readStopOrders (A2-S03).
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

export type StopPick = { code: string; by: "person" | "owner"; words: string | null };
type Row = { order_id: string; code: string; words: string | null; is_fix: boolean; at: string };

export async function readStopPicks(orderIds: readonly string[], c: Pick<SupabaseClient, "from"> = getClient()): Promise<Record<string, StopPick> | null> {
  if (!orderIds.length) return {};
  try {
    const { data, error } = await c.from("stop_reasons").select("order_id, code, words, is_fix, at").in("order_id", [...orderIds]).order("at", { ascending: true });
    if (error || !Array.isArray(data)) return null;
    const out: Record<string, StopPick> = {};
    for (const r of data as Row[]) {
      if (out[r.order_id]?.by === "owner" && !r.is_fix) continue;
      out[r.order_id] = { code: r.code, by: r.is_fix ? "owner" : "person", words: r.words };
    }
    return out;
  } catch {
    return null;
  }
}
