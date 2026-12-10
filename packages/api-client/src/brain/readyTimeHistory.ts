// Epic 2 (2-S03): a kitchen's Accept, Ready and Cancel times since a start, with item counts. No personal column.
// Web: app/supabase/migrations/0001_schema.sql:34-42 (order_events), 0032_dispatch_batch.sql:62-63 (event names).
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";
import type { OrderLine } from "../liveOrders";

/** Same fields as brain's ReadyTimeOrder. */
export type ReadyTimeHistoryRow = { orderId: string; acceptedAt: string; readyAt: string | null; cancelledAt: string | null; itemCount: number; lineCount: number };

type Ev = { order_id: string; event: string; created_at: string };
const KEY: Record<string, "acceptedAt" | "readyAt" | "cancelledAt"> = { "order.accepted": "acceptedAt", "order.ready": "readyAt", "order.cancelled": "cancelledAt" };

export async function readReadyTimeHistory(kitchenId: string, since: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<ReadyTimeHistoryRow[] | null> {
  try {
    // ponytail: one page (the server's 1000-row cap); page it like fetchOrders when a kitchen passes about 330 orders in the window.
    const ev = await c.from("order_events").select("order_id, event, created_at").eq("kitchen_id", kitchenId)
      .in("event", Object.keys(KEY)).gte("created_at", since).order("created_at", { ascending: true });
    if (ev.error || !Array.isArray(ev.data)) return null;
    const by: Record<string, Partial<Record<"acceptedAt" | "readyAt" | "cancelledAt", string>>> = {};
    for (const r of ev.data as Ev[]) {
      const k = KEY[r.event], o = (by[r.order_id] ??= {});
      if (k && !o[k]) o[k] = r.created_at;   // the first event of each kind wins
    }
    const ids = Object.keys(by).filter((id) => by[id].acceptedAt);
    if (ids.length === 0) return [];
    const od = await c.from("orders").select("id, items").in("id", ids);
    if (od.error || !Array.isArray(od.data)) return null;
    const items = new Map((od.data as { id: string; items: OrderLine[] | null }[]).map((r) => [r.id, Array.isArray(r.items) ? r.items : []]));
    return ids
      .map((id) => {
        const lines = items.get(id) ?? [];
        return { orderId: id, acceptedAt: by[id].acceptedAt!, readyAt: by[id].readyAt ?? null, cancelledAt: by[id].cancelledAt ?? null,
          itemCount: lines.reduce((n, l) => n + (Number(l.qty) || 0), 0), lineCount: lines.length };
      })
      .sort((a, b) => Date.parse(a.acceptedAt) - Date.parse(b.acceptedAt) || (a.orderId < b.orderId ? -1 : 1));
  } catch {
    return null;
  }
}
