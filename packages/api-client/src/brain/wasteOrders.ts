// Epic 6 (6-S25): the orders of one kitchen for the waste ledger, with their dishes, cooking stamp and cancel time.
// No personal column is asked. Web origin/main d7bd1305: 0001_schema.sql:19-42 (orders, order_events), 0003_order_functions.sql:66-72 (event names).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { IsoTime, WasteOrder } from "@goserve/brain";
import { getClient } from "../live";
import type { OrderLine } from "../liveOrders";

export const WASTE_ORDER_COLS = "id, kitchen_id, status, created_at, delivered_at, cancelled_by, cancel_reason, items";
const COOK_EVENTS = ["order.preparing", "order.ready"];
// ponytail: reasonCode only for this fixed word; A2-S17 brings the picked code later. Any other words are dropped, never kept.
const REFUSED = "refused_at_door";

type WasteOrderRow = {
  id: string; kitchen_id: string; status: string; created_at: string; delivered_at: string | null;
  cancelled_by: string | null; cancel_reason: string | null; items: OrderLine[] | null;
};

export async function readWasteOrders(
  kitchenId: string, from: IsoTime, to: IsoTime, c: Pick<SupabaseClient, "from"> = getClient(),
): Promise<WasteOrder[] | null> {
  try {
    // ponytail: one page of 1000 orders; page it like fetchOrders when a kitchen passes that in a span.
    const { data, error } = await c.from("orders").select(WASTE_ORDER_COLS)
      .eq("kitchen_id", kitchenId).gte("created_at", from).lt("created_at", to).range(0, 999);
    if (error || !Array.isArray(data)) return null;
    const rows = data as WasteOrderRow[];
    if (rows.length === 0) return [];
    const ev = await c.from("order_events").select("order_id, event, created_at")
      .in("order_id", rows.map((r) => r.id)).in("event", [...COOK_EVENTS, "order.cancelled"]).order("created_at", { ascending: true });
    if (ev.error || !Array.isArray(ev.data)) return null;
    const cooked = new Map<string, string>(), cancelled = new Map<string, string>();
    for (const e of ev.data as { order_id: string; event: string; created_at: string }[]) {
      const first = COOK_EVENTS.includes(e.event) ? cooked : e.event === "order.cancelled" ? cancelled : null;
      if (first && !first.has(e.order_id)) first.set(e.order_id, e.created_at);
    }
    return rows.map((r) => ({
      orderId: r.id, kitchenId: r.kitchen_id, status: r.status, placedAt: r.created_at, deliveredAt: r.delivered_at ?? null,
      cookedAt: cooked.get(r.id) ?? null, cancelledAt: cancelled.get(r.id) ?? null, cancelledBy: r.cancelled_by ?? null,
      reasonCode: r.cancel_reason === REFUSED ? REFUSED : null,
      lines: (r.items ?? []).map((l) => ({ dishId: l.menu_item_id, name: l.name, qty: l.qty })),
    }));
  } catch {
    return null;
  }
}
