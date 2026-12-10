// A2-S03: read the stopped orders of a time window. The cancel event finds them (and gives the stop time and the actor),
// then one read of those orders. Null when a read fails; no personal column is asked.
// Web origin/main d7bd1305: cancelled_by supabase/migrations/20261108120000_cancelled_by.sql; the cancel event
// supabase/migrations/20261201140000_order_watch.sql:15-16; admin may read both, app/supabase/migrations/0013_city_model.sql:107-108.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

export type StopOrder = {
  orderId: string;
  kitchenId: string;
  status: string;
  placedAt: string;
  stoppedAt: string;
  cancelReason: string | null;
  cancelledBy: string | null;
  cancelActor: string | null;
};
type EventRow = { order_id: string; kitchen_id: string; actor: string | null; created_at: string };
type OrderRow = { id: string; kitchen_id: string; status: string; created_at: string; cancel_reason: string | null; cancelled_by: string | null };

export async function readStopOrders(q: { from: string; to: string; kitchenId?: string }, c: Pick<SupabaseClient, "from"> = getClient()): Promise<StopOrder[] | null> {
  try {
    let ask = c.from("order_events").select("order_id, kitchen_id, actor, created_at").eq("event", "order.cancelled").gte("created_at", q.from).lt("created_at", q.to);
    if (q.kitchenId) ask = ask.eq("kitchen_id", q.kitchenId);
    const ev = await ask;
    if (ev.error || !Array.isArray(ev.data)) return null;
    const cancels = new Map<string, EventRow>();
    for (const e of ev.data as EventRow[]) if (!cancels.has(e.order_id)) cancels.set(e.order_id, e);
    if (!cancels.size) return [];
    const od = await c.from("orders").select("id, kitchen_id, status, created_at, cancel_reason, cancelled_by").in("id", [...cancels.keys()]);
    if (od.error || !Array.isArray(od.data)) return null;
    return (od.data as OrderRow[]).map((o) => {
      const e = cancels.get(o.id) as EventRow;
      return { orderId: o.id, kitchenId: o.kitchen_id, status: o.status, placedAt: o.created_at, stoppedAt: e.created_at, cancelReason: o.cancel_reason, cancelledBy: o.cancelled_by, cancelActor: e.actor };
    });
  } catch {
    return null;
  }
}
