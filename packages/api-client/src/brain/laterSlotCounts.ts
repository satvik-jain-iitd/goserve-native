// 7-S26: the booked count of each later slot of one kitchen, keyed like the slots of 7-S02 (India time text).
// Function: docs/ai-plan/sql/7/004_later_slot_counts_v1.sql. A failed call is null (architecture 3.2); never throws.
import type { SupabaseClient } from "@supabase/supabase-js";
import { istDayOf, nudgeIstMinute, nudgeIstTime, type IsoTime } from "@goserve/brain";
import { getClient } from "../live";

export async function readLaterSlotCounts(kitchenId: string, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<Record<IsoTime, number> | null> {
  try {
    const { data, error } = await c.rpc("later_slot_counts_v1", { p_kitchen: kitchenId });
    if (error || !Array.isArray(data)) return null;
    const out: Record<IsoTime, number> = {};
    for (const r of data as { slot_from: IsoTime; booked: number }[]) out[nudgeIstTime(istDayOf(r.slot_from), nudgeIstMinute(r.slot_from))] = Number(r.booked);
    return out;
  } catch {
    return null;
  }
}
