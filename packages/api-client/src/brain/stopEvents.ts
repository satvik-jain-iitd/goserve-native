// A2-S24: read the events of each stopped order, oldest first; the same read as readStepTimes in liveOrders.ts.
// One bad read nulls only that order.
// ponytail: one ask per order is fine for under 50 stops a day; one `in` read when that grows.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

export type StopEventRow = { event: string; actor: string | null; at: string };
type Row = { event: string; actor: string | null; created_at: string };

async function readOne(orderId: string, c: Pick<SupabaseClient, "from">): Promise<StopEventRow[] | null> {
  try {
    const { data, error } = await c.from("order_events").select("event, actor, created_at").eq("order_id", orderId).order("created_at", { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return (data as Row[]).map((r) => ({ event: r.event, actor: r.actor, at: r.created_at }));
  } catch {
    return null;
  }
}

export async function readStopEvents(orderIds: readonly string[], c: Pick<SupabaseClient, "from"> = getClient()): Promise<Record<string, StopEventRow[] | null>> {
  const lists = await Promise.all(orderIds.map((id) => readOne(id, c)));
  return Object.fromEntries(orderIds.map((id, i) => [id, lists[i]]));
}
