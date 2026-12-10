// FND-0178 (S16b-2): the rider on "Your order", as web App.tsx 879-887 (d7bd1305, story D2). The database answers only for the
// customer's own order, once a rider has it (0021_order_rider.sql).
import { useEffect, useState } from "react";
import { apiClient, type liveOrders } from "@goserve/api-client";
import { webStatus, type Order } from "@goserve/domain-models";

type Card = liveOrders.RiderCard;
type Kept = { id: string; card: Card | null };
type Open = Pick<Order, "id" | "status"> | null | undefined;

/** The order to read the rider for: one that is ready or on the way, in a live build (web: riderStatus ready or out_for_delivery). */
export const riderId = (order: Open, live: boolean): string | null => {
  const step = order ? webStatus(order.status) : null;
  return live && order && (step === "ready" || step === "out_for_delivery") ? order.id : null;
};

/** This order's own card fills the rider's name and phone; otherwise the order is given back as it is. */
export const withRider = (order: Order | null, kept: Kept | null): Order | null =>
  order && kept?.card && kept.id === order.id ? { ...order, riderName: kept.card.name, riderPhone: kept.card.phone } : order;

/** S16b-4: the rider's phone for the order card on the shade: this order's own card, else the order's own phone, else null. */
export const cardRiderPhone = (order: Order | null, kept: Kept | null): string | null => withRider(order, kept)?.riderPhone || null;

/** S16b-3: a live push is built from the server row, which never has the rider (client.ts heard). A pushed order with no rider
 *  takes the rider of the given order of the same id; a pushed order's own rider wins. */
export const keepRider = (pushed: Order, given: Order | null | undefined): Order =>
  given && given.id === pushed.id ? { ...pushed, riderName: pushed.riderName || given.riderName, riderPhone: pushed.riderPhone || given.riderPhone } : pushed;

/** Read the card once. Its answer, a null one too, is given (web setRider(r)); a failed read gives nothing, and an answer that
 *  comes after stop is dropped. Returns the stop function. */
export function followRider(orderId: string, read: (id: string) => Promise<Card | null>, got: (c: Card | null) => void): () => void {
  let alive = true;
  void read(orderId).then((c) => { if (alive) got(c); }, () => undefined);
  return () => { alive = false; };
}

/** The rider's card for the order on "Your order": read again on each change of the order or its status. Before a rider has the
 *  order, or after the road, there is none (web setRider(null)). */
export function useRiderCard(order: Open, live: boolean): Kept | null {
  const [kept, setKept] = useState<Kept | null>(null);
  const id = riderId(order, live);
  useEffect(() => {
    if (!id) return;
    return followRider(id, (x) => apiClient.riderCard(x), (card) => setKept({ id, card }));
  }, [id, order?.status]);
  return id !== null && kept?.id === id ? kept : null;
}
