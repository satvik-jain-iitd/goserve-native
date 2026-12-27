// The customer's own orders on the test server, live. Port of web at 62d2cf4: lib/live.ts (read the list, then listen with
// Supabase Realtime; a 30 s read under the channel, story 967), lib/session.ts scopeFor (a customer's orders are those of
// their own session, the user id), App.tsx cancelOrder (rpc cancel_order) and lib/errorLines.ts cancelLine (story 904/1227).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DeliveryAddress, Order, OrderItem, OrderStatus } from "@goserve/domain-models";
import { getClient } from "./live";

export type OrderLine = { menu_item_id: string; name: string; qty: number; price_paise: number; extras_paise?: number };
export type OrderRow = {
  id: string; session_id: string; status: string; address: string; items: OrderLine[]; total_paise: number; created_at: string; updated_at: string; paid_by?: string | null;
  bill?: Record<string, unknown> | null; payment_method?: string | null; customer_name?: string | null; customer_phone?: string | null; kitchen_id?: string; rider_id?: string | null;
  delivered_at?: string | null; promised_at?: string | null; cancel_reason?: string | null; cancelled_by?: string | null; instructions?: string | null; drop_lat?: number | null; drop_lng?: number | null;
  rider_name?: string | null;
};
export type Scope = { column: "kitchen_id" | "session_id" | "rider_id"; value: string };

/** Web's seven steps as the apps' order status (the other way of domain-models WEB_STATUS). */
const FROM_WEB: Record<string, OrderStatus> = { placed: "confirmed", accepted: "kitchen_accepted", preparing: "preparing", ready: "ready_for_pickup", out_for_delivery: "out_for_delivery", delivered: "delivered", cancelled: "cancelled" };
export const statusFromWeb = (s: string): OrderStatus => FROM_WEB[s] ?? "confirmed";

/** A row of `orders` as the apps' Order. The server keeps paise and one address line; the slip's rows come from its bill. */
export function rowToOrder(r: OrderRow, before?: Order): Order {
  const items: OrderItem[] = (r.items ?? []).map((l) => ({ id: l.menu_item_id, menuItemId: l.menu_item_id, name: l.name, price: l.price_paise / 100, quantity: l.qty, isVeg: true, totalItemPrice: (l.price_paise * l.qty + (l.extras_paise ?? 0)) / 100 }));
  const itemTotal = items.reduce((n, i) => n + i.totalItemPrice, 0);
  const total = r.total_paise / 100;
  const address: DeliveryAddress = before?.address ?? {
    id: r.id, label: "Other", houseNumber: "", streetName: r.address, pincode: "", city: "", state: "", location: { latitude: r.drop_lat ?? 0, longitude: r.drop_lng ?? 0 },
    contactName: r.customer_name ?? "", contactPhone: r.customer_phone ?? "", deliveryInstructions: r.instructions ?? undefined,
  };
  return {
    ...(before ?? {}),
    id: r.id, displayId: r.id.slice(0, 8), customerId: r.session_id, customerName: r.customer_name ?? before?.customerName ?? "", customerPhone: r.customer_phone ?? before?.customerPhone ?? "",
    address, items: before?.items?.length ? before.items : items,
    pricing: before?.pricing ? { ...before.pricing, grandTotal: total } : { itemTotal, deliveryFee: Math.max(0, total - itemTotal), packagingFee: 0, platformFee: 0, gstAmount: 0, tipAmount: 0, discountAmount: 0, grandTotal: total },
    status: statusFromWeb(r.status), paymentMethod: r.payment_method && r.payment_method !== "cod" ? "upi_intent" : "cod", paymentStatus: r.paid_by ? "success" : "pending",
    createdAt: r.created_at, estimatedDeliveryTime: before?.estimatedDeliveryTime ?? "", actualDeliveryTime: r.delivered_at ?? undefined, riderId: r.rider_id ?? undefined, riderName: r.rider_name ?? (before?.riderId === r.rider_id ? before?.riderName : undefined),
    kitchenNotes: r.instructions ?? undefined, cancellationReason: r.cancel_reason ?? undefined, cancelledBy: r.cancelled_by ?? undefined, kitchenId: r.kitchen_id ?? undefined,
  };
}

/** The kitchen sees who comes: the first name, or the full name when two riders share it. A failed read leaves the names out. */
async function withRiderNames(rows: OrderRow[], c: SupabaseClient): Promise<OrderRow[]> {
  const ids = [...new Set(rows.flatMap((r) => (r.rider_id ? [r.rider_id] : [])))];
  if (!ids.length) return rows;
  try {
    const { data } = await c.from("riders").select("user_id, name").in("user_id", ids);
    const all = ((data ?? []) as { user_id: string; name: string | null }[]).map((x) => ({ id: x.user_id, full: (x.name ?? "").trim() }));
    const first = (n: string) => n.split(/\s+/)[0];
    const names = new Map(all.map((x) => [x.id, all.filter((y) => first(y.full).toLowerCase() === first(x.full).toLowerCase()).length > 1 ? x.full : first(x.full)]));
    return rows.map((r) => ({ ...r, rider_name: (r.rider_id && names.get(r.rider_id)) || null }));
  } catch {
    return rows;
  }
}

const PAGE = 1000;   // the API's row cap (PostgREST max-rows): a longer list is read page by page
export async function fetchOrders(scope: Scope, c: SupabaseClient = getClient()): Promise<OrderRow[]> {
  if (scope.column !== "rider_id") {
    const { data, error } = await c.from("orders").select("*").eq(scope.column, scope.value).order("created_at", { ascending: false });
    if (error) throw error;
    const rows = (data ?? []) as OrderRow[];
    return scope.column === "kitchen_id" ? withRiderNames(rows, c) : rows;
  }
  // Story 1496: the rider reads today, the admin's past days, every live job (any age) and every cash not yet handed over (any age).
  // A failed read of the number falls back to the largest range, never to a smaller one.
  const { data: pd } = await c.rpc("rider_past_days");
  const days = typeof (pd as { days?: unknown } | null)?.days === "number" ? (pd as { days: number }).days : 30;
  const from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - days - 2);   // 2 spare days: the kitchen's day can start after midnight
  const keep = `updated_at.gte.${from.toISOString()},status.not.in.(delivered,cancelled),and(status.eq.delivered,cash_handed_at.is.null,or(paid_by.is.null,paid_by.eq.cash))`;
  const all: OrderRow[] = [];
  for (let at = 0; ; at += PAGE) {
    const { data, error } = await c.from("orders").select("*").eq(scope.column, scope.value).or(keep).order("created_at", { ascending: false }).order("id").range(at, at + PAGE - 1);
    if (error) throw error;
    all.push(...((data ?? []) as OrderRow[]));
    if ((data ?? []).length < PAGE) return all;
  }
}

/** Listen for changes. onReady fires each time the server confirms (after every reconnect): the caller reads the list again then. */
export function watchOrders(scope: Scope, onOrder: (row: OrderRow, event: string) => void, o: { onReady?: () => void; onGone?: (id: string) => void; onDown?: () => void; c?: SupabaseClient } = {}): () => void {
  const c = o.c ?? getClient();
  let stopped = false;   // story 967: our own stop makes supabase-js say CLOSED; that is not a break
  const channel = c
    .channel(`orders-${scope.value}`)
    .on("postgres_changes" as never, { event: "*", schema: "public", table: "orders", filter: `${scope.column}=eq.${scope.value}` } as never, (p: { new?: Record<string, unknown>; eventType: string }) => {
      if (p.new && "id" in p.new) onOrder(p.new as OrderRow, p.eventType);
    })
    .on("postgres_changes" as never, { event: "DELETE", schema: "public", table: "orders" } as never, (p: { old?: { id?: string } }) => { if (p.old?.id) o.onGone?.(p.old.id); })
    .subscribe((status: string) => {
      if (status === "SUBSCRIBED") o.onReady?.();
      else if (!stopped && (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED")) o.onDown?.();
    });
  return () => { stopped = true; void c.removeChannel(channel); };
}

/** Story 967: the safety net under the channel, one read in flight at a time. `awake` says whether to read now (a phone in the background waits). */
export function rereadEvery(reload: () => Promise<void>, everyMs = 30_000, awake: () => boolean = () => true): () => void {
  let busy = false;
  const timer = setInterval(() => {
    if (busy || !awake()) return;
    busy = true;
    reload().catch(() => {}).finally(() => { busy = false; });
  }, everyMs);
  return () => clearInterval(timer);
}

/** Story 904/1227: the line matches the error, and is true for the customer (another phone may have cancelled first). */
export const cancelLine = (message?: string): string => {
  if (!message?.startsWith("cannot_cancel")) return "Could not reach GoServe. Check your connection and try again.";
  const now = message.split(":")[1]?.trim();
  if (now === "cancelled") return "This order is already cancelled.";
  if (now === "delivered") return "This order was already delivered.";
  return "The kitchen has started cooking, so this order cannot be cancelled now. Call the kitchen if you need to.";
};
export class CancelError extends Error {}
/** The customer cancels until cooking starts (placed or accepted); the database checks the rule. Throws CancelError with our line. */
export async function cancelMyOrder(orderId: string, c: SupabaseClient = getClient()): Promise<OrderRow | null> {
  const { data, error } = await c.rpc("cancel_order", { p_order: orderId, p_reason: null });
  if (error) throw new CancelError(cancelLine(error.message));
  return (data as { order?: OrderRow } | null)?.order ?? null;
}

// ---- the order's events (web lib/arriving.ts, story 922 and 1507) ----
/** The rider's Arriving tap is a row in order_events; the customer reads their own rows. */
export async function readArriving(orderId: string, c: SupabaseClient = getClient()): Promise<boolean> {
  const { data, error } = await c.from("order_events").select("id").eq("order_id", orderId).eq("event", "order.arriving").limit(1);
  return !error && Array.isArray(data) && data.length > 0;
}
const STEP_OF: Record<string, string> = { "order.placed": "placed", "order.accepted": "accepted", "order.preparing": "preparing", "order.ready": "ready", "order.picked_up": "out_for_delivery", "order.delivered": "delivered" };
export type StepTimes = Record<string, string>;
/** When each step of the customer's own order happened (the first event of its kind); null when the read failed. */
export async function readStepTimes(orderId: string, c: SupabaseClient = getClient()): Promise<StepTimes | null> {
  const { data, error } = await c.from("order_events").select("event, created_at").eq("order_id", orderId).order("created_at", { ascending: true });
  if (error || !Array.isArray(data)) return null;
  return stepTimesOf(data as { event: string; created_at: string }[]);
}
export const stepTimesOf = (rows: { event: string; created_at: string }[]): StepTimes => {
  const out: StepTimes = {};
  for (const r of rows) { const s = STEP_OF[r.event]; if (s && r.created_at && !out[s]) out[s] = r.created_at; }
  return out;
};
/** A new event of the order: the caller reads again (the event only says something changed). */
export function watchEvents(orderId: string, onChange: () => void, c: SupabaseClient = getClient()): () => void {
  const channel = c.channel(`arriving-${orderId}`).on("postgres_changes" as never, { event: "INSERT", schema: "public", table: "order_events", filter: `order_id=eq.${orderId}` } as never, onChange).subscribe();
  return () => { void c.removeChannel(channel); };
}
/** S28c, web lib/riderTrack.ts 16-24 watchRider with tag "eta" (App.tsx 922, d7bd130): the order's tracking row changed
 *  (a status, a rider ping); the caller reads the minutes again. Returns stop. */
export function watchTracking(orderId: string, onChange: () => void, c: SupabaseClient = getClient()): () => void {
  const channel = c.channel(`eta-${orderId}`).on("postgres_changes" as never, { event: "*", schema: "public", table: "order_tracking", filter: `order_id=eq.${orderId}` } as never, onChange).subscribe();
  return () => { void c.removeChannel(channel); };
}

// ---- the order's minutes (web lib/eta.ts readEta, d7bd1305, story 1015; FND-0178) ----
// order_tracking carries eta_lo_min, eta_late and eta_floor_min, kept by the database on every status change and rider ping.
// Never a number the server did not give: no row, or a failed read, is no answer.
export type Eta = { lo: number | null; late: boolean; at: string; floor?: number | null };
export type EtaRow = { eta_lo_min: number | null; eta_late: boolean | null; eta_floor_min: number | null; updated_at: string };
export const etaOf = (r: EtaRow | null): Eta | null =>
  r ? { lo: r.eta_lo_min ?? null, late: !!r.eta_late, at: r.updated_at, floor: r.eta_floor_min ?? null } : null;
export async function readEta(orderId: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<Eta | null> {
  const { data, error } = await c.from("order_tracking").select("eta_lo_min, eta_late, eta_floor_min, updated_at").eq("order_id", orderId).maybeSingle();
  return error ? null : etaOf(data as EtaRow | null);
}

// ---- the rider on the customer's own order (web lib/supabase.ts fetchRiderCard, d7bd1305, story D2; FND-0178) ----
// The database answers only for the caller's own order. No phone is no card; a rider with no name is "Your rider".
export type RiderCard = { name: string; phone: string };
export const riderCardOf = (data: unknown): RiderCard | null => {
  const r = Array.isArray(data) ? (data[0] as { name?: string | null; phone?: string | null } | undefined) : undefined;
  return r?.phone ? { name: r.name || "Your rider", phone: r.phone } : null;
};
export async function fetchRiderCard(orderId: string, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<RiderCard | null> {
  const { data, error } = await c.rpc("order_rider", { p_order: orderId });
  return error ? null : riderCardOf(data);
}
