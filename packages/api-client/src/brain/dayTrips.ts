// A4-S14: each order of one India day with its rider, Ready time, job-given time and delivered time.
// Ready = the first order.ready; given = the last order.assigned (assign_rider writes one on every assign);
// the rider is the one who holds the order now. No name, phone or address column is read. Null on any failed read.
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, slotOf, type IsoTime, type IstDay } from "@goserve/brain";
import { getClient } from "../live";

// The shape of brain's RiderTrip (riderLedger.ts, A4-S07). Swap to `import type { RiderTrip } from "@goserve/brain"`
// once brain's index.ts exports riderLedger.
type DayTrip = { orderId: string; riderId: string | null; readyAt: IsoTime | null; givenAt: IsoTime | null; deliveredAt: IsoTime | null };
type OrderRow = { id: string; rider_id: string | null; delivered_at: IsoTime | null };
type EventRow = { order_id: string; event: string; created_at: IsoTime };

export async function readDayTrips(day: IstDay, c: Pick<SupabaseClient, "from"> = getClient()): Promise<DayTrip[] | null> {
  try {
    const o = await c.from("orders").select("id, rider_id, delivered_at")
      .gte("created_at", slotOf(`${day}T00`).from).lt("created_at", slotOf(`${addDays(day, 1)}T00`).from);
    if (o.error || !Array.isArray(o.data)) return null;
    const orders = (o.data as OrderRow[]).filter((r) => r.rider_id !== null);
    if (orders.length === 0) return [];
    const e = await c.from("order_events").select("order_id, event, created_at")
      .in("order_id", orders.map((r) => r.id)).in("event", ["order.ready", "order.assigned"]);
    if (e.error || !Array.isArray(e.data)) return null;
    const ready: Record<string, IsoTime> = {}, given: Record<string, IsoTime> = {};
    for (const r of e.data as EventRow[]) {
      const at = Date.parse(r.created_at), was = r.event === "order.ready" ? ready[r.order_id] : given[r.order_id];
      if (r.event === "order.ready" && (!was || at < Date.parse(was))) ready[r.order_id] = r.created_at;
      if (r.event === "order.assigned" && (!was || at > Date.parse(was))) given[r.order_id] = r.created_at;
    }
    return orders.map((r) => ({ orderId: r.id, riderId: r.rider_id, readyAt: ready[r.id] ?? null, givenAt: given[r.id] ?? null, deliveredAt: r.delivered_at }));
  } catch {
    return null;
  }
}
