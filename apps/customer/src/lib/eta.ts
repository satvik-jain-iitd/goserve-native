// FND-0178 (S16a-3): the open order's minutes from the server, as web App.tsx 913-925 (d7bd1305, story 1015).
import { useEffect, useState } from "react";
import { apiClient, liveOrders } from "@goserve/api-client";
import type { Order } from "@goserve/domain-models";

type Eta = liveOrders.Eta;
type Kept = { id: string; eta: Eta };
type Open = Pick<Order, "id" | "status"> | { id: string; status: string } | null | undefined;

/** The order to read for: one that is not delivered or cancelled, in a live build (web etaLive). */
export const followId = (order: Open, live: boolean): string | null =>
  live && order && order.status !== "delivered" && order.status !== "cancelled" ? order.id : null;

/** Read now, then every 30 s, one read at a time (rereadEvery). A null or failed read keeps the last answer, and an answer that
 *  comes after stop is dropped. Returns the stop function. */
export function followEta(orderId: string, read: (id: string) => Promise<Eta | null>, got: (e: Eta) => void, everyMs = 30_000, watch?: (id: string, onChange: () => void) => () => void): () => void {
  let alive = true;
  const once = () => read(orderId).then((e) => { if (alive && e) got(e); }, () => undefined);
  void once();
  const stop = liveOrders.rereadEvery(once, everyMs);
  const unwatch = watch?.(orderId, () => { if (alive) void once(); });   // S28c: and on every change of the tracking row
  return () => { alive = false; stop(); unwatch?.(); };
}

/** The answer the screen gets: this order's own while it is open. Another order starts from none. */
export const etaFor = (kept: Kept | null, order: Open, live: boolean): Eta | null => {
  const id = followId(order, live);
  return id !== null && kept?.id === id ? kept.eta : null;
};

/** The open order's minutes: read now, again on each status change (the effect runs again) and every 30 s.
 *  And on each realtime change of the order's tracking row (S28c, web watchRider "eta"). */
export function useEta(order: Open, live: boolean): Eta | null {
  const [kept, setKept] = useState<Kept | null>(null);
  const id = followId(order, live);
  useEffect(() => {
    if (!id) return;
    return followEta(id, (x) => apiClient.eta(x), (eta) => setKept({ id, eta }), 30_000, (x, f) => liveOrders.watchTracking(x, f));
  }, [id, order?.status]);
  return etaFor(kept, order, live);
}
