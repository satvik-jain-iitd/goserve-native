// The staff apps on the test server. Port of web at 62d2cf4: screens/KitchenGate.tsx (who is signed in, which kitchen,
// the open switch), lib/session.ts myKitchen, lib/admin.ts claimInvites, HAS_PASSWORD and setDish, lib/orders.ts act,
// changeStatus and declineOrder (POST /order-actions with the signed-in user's own token; staff keep the server's line).
import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureSession, getClient, server, serverFetch } from "./live";
import { NO_INTERNET, PlaceError, refusalLine, type PlacedOrder } from "./liveOrder";

export const HAS_PASSWORD = "This account also has a GoServe password. Staff sign in with Google only. Ask the owner.";

export type StaffWho = { userId: string; guest: boolean; email: string | null };
/** The phone's login (a guest's when nobody signed in). */
export async function staffWho(c: SupabaseClient = getClient()): Promise<StaffWho> {
  const userId = await ensureSession(c);
  let guest = true, email: string | null = null;
  try { const { data } = await c.auth.getUser(); guest = data.user?.is_anonymous !== false; email = data.user?.email ?? null; } catch { /* unknown: not signed in */ }
  return { userId, guest, email };
}

/** Story 875: how many waiting invites this account just claimed; -1 when it has a password (staff sign in with Google only). */
export async function claimInvites(c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<number> {
  try { const { data, error } = await c.rpc("claim_my_invites"); return error || typeof data !== "number" ? 0 : data; } catch { return 0; }
}
export async function myKitchen(userId: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<string | null> {
  const { data, error } = await c.from("kitchen_staff").select("kitchen_id").eq("user_id", userId).limit(1);
  return error ? null : ((data?.[0] as { kitchen_id?: string } | undefined)?.kitchen_id ?? null);
}
export type KitchenRow = { name: string; open: boolean | null; opens_at: string | null; closes_at: string | null; lat: number | null; lng: number | null };
/** The kitchen's row; open stays unknown (null) when it could not be read, so the switch is off. */
export async function kitchenRow(id: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<KitchenRow> {
  const { data, error } = await c.from("kitchens").select("name, open, opens_at, closes_at, lat, lng").eq("id", id).limit(1);
  const r = data?.[0] as Partial<KitchenRow> | undefined;
  return { name: r?.name ?? "Your kitchen", open: error || !r ? null : r.open !== false, opens_at: r?.opens_at ?? null, closes_at: r?.closes_at ?? null, lat: r?.lat ?? null, lng: r?.lng ?? null };
}

export type KitchenDoor = { status: "signed_out" } | { status: "not_staff"; email: string | null; hasPassword: boolean } | { status: "staff"; kitchenId: string; row: KitchenRow; email: string | null };
/** Web KitchenGate: K1 when no Google sign-in yet, K2 when the account is not on the staff list, else the kitchen. */
export async function kitchenDoor(): Promise<KitchenDoor> {
  const who = await staffWho();
  let k = await myKitchen(who.userId);
  const claimed = !k && !who.guest ? await claimInvites() : 0;
  if (claimed > 0) k = await myKitchen(who.userId);   // story 875: an invite the sign-up trigger missed
  if (k) return { status: "staff", kitchenId: k, row: await kitchenRow(k), email: who.email };
  return who.guest ? { status: "signed_out" } : { status: "not_staff", email: who.email, hasPassword: claimed === -1 };
}
/** The open switch (rpc set_kitchen_open). Answers our line on a refusal, or null. */
export async function setKitchenOpen(kitchenId: string, open: boolean, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<string | null> {
  const { error } = await c.rpc("set_kitchen_open", { p_kitchen: kitchenId, p_open: open });
  return error ? "Could not change the kitchen. Try again." : null;
}
/** Staff sign out: the staff apps leave the phone's customer details alone (web review of 1996). */
export async function staffSignOut(c: SupabaseClient = getClient()): Promise<void> { await c.auth.signOut({ scope: "local" }); }

/** A dish sold out or back (web KitchenTools, admin setDish). */
export async function setDishAvailable(id: string, available: boolean, c: Pick<SupabaseClient, "from"> = getClient()): Promise<string | null> {
  const { error } = await c.from("menu_items").update({ available }).eq("id", id);
  return error ? "Could not save. Try again." : null;
}

// ---- the order's next step (web lib/orders.ts act) ----
async function act(orderId: string, action: string, reason?: string, method?: string): Promise<PlacedOrder> {
  const { url, key } = server();
  let res: Response;
  try {
    const token = (await getClient().auth.getSession()).data.session?.access_token ?? "";
    res = await serverFetch(`${url}/functions/v1/order-actions`, {
      method: "POST", headers: { "content-type": "application/json", apikey: key, authorization: `Bearer ${token}` },
      body: JSON.stringify({ order_id: orderId, action, ...(reason === undefined ? {} : { reason }), ...(method === undefined ? {} : { method }) }),
    });
  } catch {
    throw new PlaceError(NO_INTERNET, "network");
  }
  const a = await res.json().catch(() => null) as { ok?: boolean; order?: PlacedOrder; error?: string; message?: string } | null;
  if (res.ok && a?.ok && a.order) return a.order;
  const code = typeof a?.error === "string" ? a.error : "unknown";
  if (a && a.ok === false && typeof a.message === "string") throw new PlaceError(a.message, code);   // the staff screens keep the server's line
  throw new PlaceError("Something went wrong. Please try again.", "unknown");
}
const STEP: Record<string, string> = { accepted: "accept", preparing: "prepare", ready: "ready", out_for_delivery: "pickup", delivered: "deliver" };
/** One step forward (web changeStatus). `to` is web's status; `method` only for delivered (how the customer paid at the door, story 1262). */
export async function changeStatus(orderId: string, to: string, method?: string): Promise<PlacedOrder> {
  const action = STEP[to];
  if (!action) throw new PlaceError("Something went wrong. Please try again.", "unknown");
  return act(orderId, action, undefined, method);
}
export const MIN_REASON = 20;
/** Story 934: the kitchen declines a new order with a reason the customer reads. */
export async function declineOrder(orderId: string, reason: string): Promise<PlacedOrder> {
  const r = reason.trim();
  if (r.length < MIN_REASON) throw new PlaceError(`Write at least ${MIN_REASON} characters so the customer understands.`, "reason_short");
  return act(orderId, "cancel", r);
}
/** Web addEvent: the rider says they are near the door. */
export const sayArriving = (orderId: string): Promise<PlacedOrder> => act(orderId, "arriving");

// ---- the rider (web lib/rider.ts, screens/RiderGate.tsx) ----
export type RiderRow = { name: string | null; phone?: string | null; online: boolean };
export const LOCATION_EVERY_MS = 10_000;
export const shouldSendLocation = (lastSentMs: number | null, nowMs: number): boolean => lastSentMs === null || nowMs - lastSentMs >= LOCATION_EVERY_MS;
/** The rider's own row (other riders' rows are readable by kitchen staff and admins, so ask for this user's). */
export async function getRider(userId: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<RiderRow | null> {
  const { data, error } = await c.from("riders").select("name, phone, online").eq("user_id", userId).limit(1);
  if (error) throw error;
  return (data?.[0] as RiderRow | undefined) ?? null;
}
export async function setRiderOnline(userId: string, online: boolean, c: Pick<SupabaseClient, "from"> = getClient()): Promise<boolean> {
  return !(await c.from("riders").update({ online, updated_at: new Date().toISOString() }).eq("user_id", userId)).error;
}
/** Story H14: the rider's last place, and one history row. */
export async function sendLocation(lat: number, lng: number, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<boolean> {
  return !(await c.rpc("rider_ping", { p_lat: lat, p_lng: lng })).error;
}
/** DEC-20: the rider's sign-in token for the phone's own place service (a fresh one when the service asks), null when signed out. */
export async function riderToken(fresh = false, c: Pick<SupabaseClient, "auth"> = getClient()): Promise<string | null> {
  try {
    const { data } = fresh ? await c.auth.refreshSession() : await c.auth.getSession();
    return data.session?.access_token ?? null;
  } catch { return null; }
}
/** Every new token the app's sign-in gets (refreshed while the app is in front), for the place service. Returns a stop. */
export function watchRiderToken(onToken: (t: string) => void, c: Pick<SupabaseClient, "auth"> = getClient()): () => void {
  const { data } = c.auth.onAuthStateChange((event, session) => { if (session?.access_token && (event === "TOKEN_REFRESHED" || event === "SIGNED_IN")) onToken(session.access_token); });
  return () => data.subscription.unsubscribe();
}
export type RiderDoor = { status: "signed_out" } | { status: "not_rider"; hasPassword: boolean } | { status: "rider"; userId: string; row: RiderRow };
/** Web RiderGate: R1 when no Google sign-in yet, R2 when the account is not on the rider list, else the rider. */
export async function riderDoor(): Promise<RiderDoor> {
  const who = await staffWho();
  let r = await getRider(who.userId);
  const claimed = !r && !who.guest ? await claimInvites() : 0;
  if (claimed > 0) r = await getRider(who.userId);
  if (r) return { status: "rider", userId: who.userId, row: r };
  return who.guest ? { status: "signed_out" } : { status: "not_rider", hasPassword: claimed === -1 };
}

// ---- the admin (web screens/AdminScreen.tsx load, lib/admin.ts isAdmin, and the settings files) ----
export const isAdmin = async (c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<boolean> => { const { data, error } = await c.rpc("is_admin"); return !error && data === true; };
export type AdminDoor = { status: "signed_out" } | { status: "not_admin"; hasPassword: boolean } | { status: "admin"; userId: string; first: string; email: string | null };
/** A1 when there is no Google sign-in yet, A2 when the account is not on the admin list (story 968: an invite is claimed first). */
export async function adminDoor(c: SupabaseClient = getClient()): Promise<AdminDoor> {
  const userId = await ensureSession(c);
  let guest = true, email: string | null = null, full = "";
  try { const { data } = await c.auth.getUser(); guest = data.user?.is_anonymous !== false; email = data.user?.email ?? null; const m = (data.user?.user_metadata ?? {}) as { full_name?: string; name?: string }; full = String(m.full_name ?? m.name ?? "").trim(); } catch { /* unknown: not signed in */ }
  const hasPassword = (await claimInvites(c)) === -1;
  if (await isAdmin(c)) return { status: "admin", userId, first: full.split(/\s+/)[0] || (email ?? "").split("@")[0] || "you", email };
  return guest ? { status: "signed_out" } : { status: "not_admin", hasPassword };
}

/** Every admin setting as web reads them (each rpc answers its value with who changed it and when). */
export type AdminSettingsRead = {
  fee_paise: number; swap_pct: number; methods: ("cash" | "upi_door")[]; qr: boolean; early: { on: boolean; amount_paise: number }; incentive: { on: boolean; amount_paise: number };
  past_days: number; otp: boolean; email: boolean; handover: { kitchen: boolean; customer: boolean }; support_phone: string | null;
  stamps: Record<string, { by: string | null; at: string | null }>;
};
async function get<T>(fn: string, c: Pick<SupabaseClient, "rpc">): Promise<T> {
  const { data, error } = await c.rpc(fn);
  if (error || data === null || data === undefined) throw error ?? new Error(fn);
  return data as T;
}
type Stamped = { updated_by: string | null; updated_at: string | null };
export async function readAdminSettings(c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<AdminSettingsRead> {
  const [fee, swap, pay, qr, early, inc, days, otp, email, hand, phone] = await Promise.all([
    get<{ amount_paise: number } & Stamped>("delivery_fee_get_v1", c), get<{ pct: number } & Stamped>("swap_discount_get_v2", c),
    get<{ methods: ("cash" | "upi_door")[] } & Stamped>("payment_methods_get_v2", c), get<{ object: string | null } & Stamped>("upi_qr_get_v2", c),
    get<{ on: boolean; amount_paise: number } & Stamped>("early_friend_get_v2", c), get<{ on: boolean; amount_paise: number } & Stamped>("rider_incentive_get_v2", c),
    get<{ days: number } & Stamped>("rider_past_days_get_v2", c), get<{ on: boolean } & Stamped>("otp_login_get_v2", c), get<{ on: boolean } & Stamped>("email_login_get_v2", c),
    get<Record<"kitchen" | "customer", { on: boolean } & Stamped>>("handover_switch_get_v1", c), get<{ phone: string | null } & Stamped>("support_phone_get_v2", c),
  ]);
  const st = (x: Stamped) => ({ by: x.updated_by, at: x.updated_at });
  return {
    fee_paise: fee.amount_paise, swap_pct: swap.pct, methods: pay.methods, qr: !!qr.object, early: { on: early.on, amount_paise: early.amount_paise }, incentive: { on: inc.on, amount_paise: inc.amount_paise },
    past_days: days.days, otp: otp.on, email: email.on, handover: { kitchen: hand.kitchen.on, customer: hand.customer.on }, support_phone: phone.phone,
    stamps: { fee: st(fee), swapPct: st(swap), methods: st(pay), qr: st(qr), earlyOn: st(early), earlyAmount: st(early), incentiveOn: st(inc), incentive: st(inc), pastDays: st(days), otpLogin: st(otp), emailLogin: st(email), handoverKitchen: st(hand.kitchen), handoverCustomer: st(hand.customer), supportPhone: st(phone) },
  };
}
/** One save, as web's: null when it was saved, else the server's line or ours. */
async function save(fn: string, args: Record<string, unknown>, c: Pick<SupabaseClient, "rpc">): Promise<string | null> {
  const { data, error } = await c.rpc(fn, args);
  if (error) return "Could not save. Try again.";
  const d = data as { ok?: boolean; message?: unknown } | null;
  return d?.ok === true ? null : typeof d?.message === "string" ? d.message : "Could not save. Try again.";
}
export const adminSave = {
  fee: (rupees: number, c: Pick<SupabaseClient, "rpc"> = getClient()) => save("delivery_fee_set_v1", { p_amount_paise: rupees * 100 }, c),
  swapPct: (pct: number, c: Pick<SupabaseClient, "rpc"> = getClient()) => save("swap_discount_set_v2", { p_pct: pct }, c),
  early: (on: boolean, rupees: number, c: Pick<SupabaseClient, "rpc"> = getClient()) => save("early_friend_set_v2", { p_on: on, p_amount_paise: rupees * 100 }, c),
  incentive: (on: boolean, rupees: number, c: Pick<SupabaseClient, "rpc"> = getClient()) => save("rider_incentive_set_v2", { p_on: on, p_amount_paise: rupees * 100 }, c),
  pastDays: (days: number, c: Pick<SupabaseClient, "rpc"> = getClient()) => save("rider_past_days_set_v2", { p_days: days }, c),
  otp: (on: boolean, c: Pick<SupabaseClient, "rpc"> = getClient()) => save("otp_login_set_v2", { p_on: on }, c),
  email: (on: boolean, c: Pick<SupabaseClient, "rpc"> = getClient()) => save("email_login_set_v2", { p_on: on }, c),
  handover: (which: "kitchen" | "customer", on: boolean, c: Pick<SupabaseClient, "rpc"> = getClient()) => save("handover_switch_set_v1", { p_which: which, p_on: on }, c),
  supportPhone: (text: string, c: Pick<SupabaseClient, "rpc"> = getClient()) => { const t = text.replace(/ /g, ""); return save("support_phone_set_v2", { p_phone: t === "" ? null : t }, c); },
  /** Story 1263: the database keeps one way to pay on; the answer is the methods now on, or a line. */
  payMethod: async (method: "cash" | "upi_door", on: boolean, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<{ methods: ("cash" | "upi_door")[] } | { line: string }> => {
    const { data, error } = await c.rpc("payment_methods_set_v2", { p_method: method, p_on: on });
    if (error) return { line: "Could not save. Try again." };
    const d = data as { ok?: boolean; methods?: unknown; message?: unknown } | null;
    if (d?.ok === true && Array.isArray(d.methods)) return { methods: d.methods as ("cash" | "upi_door")[] };
    return { line: typeof d?.message === "string" ? d.message : "Could not save. Try again." };
  },
};

/** The assigned rider ends an order on the way: the customer refused or was not there (web signals.ts riderRefused). */
export async function riderRefused(orderId: string, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<boolean> {
  const { error } = await c.rpc("rider_refused", { p_order: orderId });
  return !error;
}
/** Story 1319: handed over, but the money did not come. Null when saved; else the refusal word or "failed". */
export async function riderMoneyNotCollected(orderId: string, reason: string, note: string | null, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<string | null> {
  const { data, error } = await c.rpc("rider_money_not_collected_v1", { p_order: orderId, p_reason: reason, p_note: note });
  if (error) return "failed";
  const r = data as { ok?: boolean; error?: string } | null;
  return r?.ok ? null : r?.error ?? "failed";
}

// ---- the door steps (web lib/arriving.ts, story 1182): the rider cannot read order_events, so two narrow functions serve them ----
/** When Arriving was sent for the rider's own order, or null. A reload or a second phone opens step 3 from this. */
export async function riderArrivingAt(orderId: string, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<string | null> {
  const { data, error } = await c.rpc("rider_arriving_at", { p_order: orderId });
  return !error && typeof data === "string" ? data : null;
}
/** "I am at the door" while the phone said far (metres) or had no place (null); a failure is ignored, the step still moves. */
export async function riderAtDoor(orderId: string, metres: number | null, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<void> {
  try { await c.rpc("rider_at_door", { p_order: orderId, p_metres: metres }); } catch { /* the rider goes on either way */ }
}

// ---- what the rider screen reads (web lib/pastDays, payMethods readRiderQr, rider fetchKitchen/fetchOnlyKitchen) ----
/** The admin's past days for the rider's Today; throws when it cannot be read (the row then says so). */
export async function readPastDays(c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<number> {
  const { data, error } = await c.rpc("rider_past_days");
  const d = data as { days?: unknown } | null;
  if (error || typeof d?.days !== "number") throw error ?? new Error("no setting");
  return d.days;
}
/** The public address of a QR object, from this app's own server address: the database holds a name, never an address. */
export const qrAddress = (object: string | null, base: string = server().url): string | null =>
  object && /^qr-[0-9a-f-]{36}\.(png|jpg|webp)$/.test(object) ? `${base}/storage/v1/object/public/upi-qr/${object}` : null;
/** The rider's read of the UPI QR: its address, null when none is set, ok false when the read failed. */
export async function readRiderQr(c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<{ ok: true; url: string | null } | { ok: false }> {
  try { const { data, error } = await c.rpc("upi_qr_object"); return error ? { ok: false } : { ok: true, url: typeof data === "string" ? qrAddress(data) : null }; } catch { return { ok: false }; }
}
export type KitchenCardRow = { name: string; address: string | null; opens_at: string | null; closes_at: string | null; lat: number | null; lng: number | null; phone: string | null };
const KITCHEN_COLS = "name, address, opens_at, closes_at, lat, lng, phone";
/** The kitchen to pick up at, by the order's kitchen id. */
export async function fetchKitchenCard(kitchenId: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<KitchenCardRow | null> {
  const { data, error } = await c.from("kitchens").select(KITCHEN_COLS).eq("id", kitchenId).limit(1);
  if (error) throw error;
  return (data?.[0] as KitchenCardRow | undefined) ?? null;
}
/** Stories 1445/1440: a rider with no order yet: when exactly one real kitchen is active it is his, else null. */
export async function fetchOnlyKitchen(c: Pick<SupabaseClient, "from"> = getClient()): Promise<KitchenCardRow | null> {
  const { data, error } = await c.from("kitchens").select(KITCHEN_COLS).eq("active", true).eq("synthetic", false).limit(2);
  return !error && data?.length === 1 ? (data[0] as KitchenCardRow) : null;
}
/** Web story 1794 (App.tsx 784-787): a rider's tap made a moment before the admin cancelled gets the true line, never a code. */
export const ADMIN_CANCELLED = "This order was cancelled.";
export async function riderRefusalLine(orderId: string, e: unknown, c: Pick<SupabaseClient, "from"> = getClient()): Promise<string | null> {
  const line = refusalLine(e);
  if (line === null) return null;
  try {
    const { data } = await c.from("orders").select("id,status,cancelled_by").eq("id", orderId);
    const row = (data as { id: string; status: string; cancelled_by: string | null }[] | null)?.find((r) => r.id === orderId);
    return row?.status === "cancelled" && row.cancelled_by === "admin" ? ADMIN_CANCELLED : line;
  } catch { return line; }
}
