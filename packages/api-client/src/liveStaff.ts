// The staff apps on the test server. Port of web at 62d2cf4: screens/KitchenGate.tsx (who is signed in, which kitchen,
// the open switch), lib/session.ts myKitchen, lib/admin.ts claimInvites, HAS_PASSWORD and setDish, lib/orders.ts act,
// changeStatus and declineOrder (POST /order-actions with the signed-in user's own token; staff keep the server's line).
import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureSession, getClient, server, serverFetch } from "./live";
import { NO_INTERNET, PlaceError, type PlacedOrder } from "./liveOrder";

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
