// 3-S11: score today's fixed 45 minutes on real test orders of one kitchen (brain promiseScore, 3-S07).
// Only six plain columns: no name, phone, address or drop point. A failed read is null (as readEta, liveOrders.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import { minutesBetween, promiseScore, type IsoTime, type PromiseScore, type PromiseScoreRow } from "@goserve/brain";
import { getClient } from "../live";

export const PROMISE_ORDER_COLS = "id, kitchen_id, status, created_at, promised_at, delivered_at";

type Row = { id: string; kitchen_id: string; status: string; created_at: IsoTime; promised_at: IsoTime | null; delivered_at: IsoTime | null };

export async function readPromiseScore(kitchenId: string, from: IsoTime, to: IsoTime, c: Pick<SupabaseClient, "from"> = getClient()): Promise<PromiseScore | null> {
  try {
    const { data, error } = await c.from("orders").select(PROMISE_ORDER_COLS).eq("kitchen_id", kitchenId).gte("created_at", from).lt("created_at", to);
    if (error || !Array.isArray(data)) return null;
    const rows: PromiseScoreRow[] = (data as Row[]).flatMap((r) => (r.promised_at
      ? [{ promisedMin: minutesBetween(r.created_at, r.promised_at), tookMin: r.delivered_at ? minutesBetween(r.created_at, r.delivered_at) : null, status: r.status }]
      : []));
    return promiseScore(rows);
  } catch {
    return null;
  }
}
