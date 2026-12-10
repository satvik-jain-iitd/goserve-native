// F1-S22: the step times of many orders in one read (native readStepTimes, liveOrders.ts:113-118, for many ids).
import type { SupabaseClient } from "@supabase/supabase-js";
import { stageTimesOf, type StageTimes } from "@goserve/brain";
import { getClient } from "../live";

type Row = { order_id: string; event: string; created_at: string };

export async function readOrderStages(orderIds: readonly string[], c: Pick<SupabaseClient, "from"> = getClient()): Promise<Record<string, Partial<StageTimes>> | null> {
  if (orderIds.length === 0) return {};
  try {
    const { data, error } = await c.from("order_events").select("order_id, event, created_at").in("order_id", [...orderIds]);
    if (error || !Array.isArray(data)) return null;
    const by: Record<string, { event: string; at: string }[]> = {};
    for (const r of data as Row[]) (by[r.order_id] ??= []).push({ event: r.event, at: r.created_at });
    return Object.fromEntries(Object.entries(by).map(([id, ev]) => [id, stageTimesOf(ev)]));
  } catch {
    return null;
  }
}
