// The admin app's data on the test server. Port of web lib/admin.ts at 62d2cf4 (story A2, A3, A4): the city (kitchens,
// people, invites, riders), the menu of a kitchen, today's orders. Row level security lets only an admin write these
// tables; the people functions check it again. Each change answers null when it worked, else one line for the admin.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "./live";

type Client = Pick<SupabaseClient, "from" | "rpc">;
const c0 = (): Client => getClient();

const MESSAGES: Record<string, string> = {
  no_such_user: "No admin account has that email yet. Ask them to sign in to the admin app with Google once, then add them.",
  last_admin: "This is the last admin. Add another admin first.",
  owner_admin: "The owner account cannot be removed.",
  not_allowed: "Not allowed.",
  invalid_kind: "Pick a role, and a kitchen for kitchen staff.",
  rider_name_needed: "Type the rider's name.",
  rider_name_long: "The name can be at most 40 characters.",
  rider_phone_bad: "Type a 10-digit mobile number.",
  not_a_rider: "This person is not a rider yet.",
  reason_required: "Give a reason for the cancel.",
  cannot_cancel: "This order can no longer be cancelled.",
  already_staff: "This person already works for another kitchen. Remove them there first.",
  staff_needs_google: "This email has a GoServe password. Staff sign in with Google only. Ask them for another Google email.",
  kitchens_pin_required: "Give the kitchen at least one pin code.",
  kitchens_phone_format: "The phone must be ten digits and start with 6, 7, 8 or 9.",
  kitchens_hours_differ: "The opening time and the closing time must be different.",
  kitchens_name_unique: "A kitchen with this name already exists.",
  menu_items_price_positive: "The price must be more than zero.",
  menu_items_name_unique: "This kitchen already has a dish with this name.",
};
/** The database's refusal as one line of ours (story 880: offline is not a refusal; story 875: the kitchen is named). */
export const adminMessage = (error: { message?: string; details?: string } | null): string | null => {
  if (!error) return null;
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(error.message ?? "")) return "No connection. Check the network and try again.";
  if (/violates foreign key constraint "orders_rider/i.test(error.message ?? "")) return "This rider still has orders on record. Try again after the update, or ask the builder.";
  if (error.message?.includes("already_staff") && error.details) return `This person already works for ${error.details}. Remove them there first.`;
  return Object.entries(MESSAGES).find(([code]) => error.message?.includes(code))?.[1] ?? "That did not work. Try again.";
};

export type KitchenRow = { id: string; name: string; address: string | null; city?: string | null; phone: string | null; pin_codes: string[]; open: boolean; active: boolean; opens_at?: string | null; closes_at?: string | null; lat?: number | null; lng?: number | null; location_accuracy_m?: number | null; location_at?: string | null };
export type PersonKind = "kitchen" | "rider" | "admin";
export type Person = { kind: PersonKind; user_id: string; email: string | null; kitchen_id: string | null; kitchen_name: string | null };
export type Invite = { id: string; email: string; kind: PersonKind; kitchen_id: string | null; kitchen_name: string | null; created_at: string };
export type RiderListRow = { user_id: string; name: string | null; phone: string | null; online: boolean; lat?: number | null; lng?: number | null; updated_at?: string };
export type Loc = { lat: number; lng: number; accuracy: number | null; at: string };
const locColumns = (l: Loc) => ({ lat: l.lat, lng: l.lng, location_accuracy_m: l.accuracy, location_at: l.at });

export async function listKitchens(c: Client = c0()): Promise<KitchenRow[]> {
  const { data, error } = await c.from("kitchens").select("id, name, address, city, phone, pin_codes, open, active, opens_at, closes_at, lat, lng, location_accuracy_m, location_at").order("name");
  if (error) throw error;
  return (data ?? []) as KitchenRow[];
}
export async function listRiders(c: Client = c0()): Promise<RiderListRow[]> {
  const { data, error } = await c.from("riders").select("user_id, name, phone, online, lat, lng, updated_at").order("name");
  if (error) throw error;
  return (data ?? []) as RiderListRow[];
}
export async function listPeople(c: Client = c0()): Promise<Person[]> { const { data, error } = await c.rpc("admin_people"); if (error) throw error; return (data ?? []) as Person[]; }
export async function listInvites(c: Client = c0()): Promise<Invite[]> { const { data, error } = await c.rpc("admin_invites"); if (error) throw error; return (data ?? []) as Invite[]; }

export type KitchenInput = { name: string; address: string; city?: string; phone: string; pins: string[]; opensAt?: string; closesAt?: string };
const kitchenColumns = (k: KitchenInput) => ({ name: k.name, address: k.address || null, city: k.city?.trim() || null, phone: k.phone || null, pin_codes: k.pins, opens_at: k.opensAt || null, closes_at: k.closesAt || null });
export const addKitchen = async (k: KitchenInput & { loc?: Loc | null }, c: Client = c0()) => adminMessage((await c.from("kitchens").insert({ ...kitchenColumns(k), ...(k.loc ? locColumns(k.loc) : {}) })).error);
export const setKitchenDetails = async (id: string, k: KitchenInput, c: Client = c0()) => adminMessage((await c.from("kitchens").update(kitchenColumns(k)).eq("id", id)).error);
export const setKitchenLocation = async (id: string, loc: Loc, c: Client = c0()) => adminMessage((await c.from("kitchens").update(locColumns(loc)).eq("id", id)).error);

const COULD_NOT_REACH = "Could not reach GoServe. Check your connection and try again.";
/** Story 900/928: remove (turn off, never delete). */
export async function removeKitchen(kitchenId: string, c: Client = c0()): Promise<string | null> {
  const { data, error } = await c.rpc("kitchen_remove_v2", { p_kitchen: kitchenId });
  if (error) {
    if (error.message?.includes("not_allowed")) return "Only an admin can remove a kitchen.";
    if (error.code === "PGRST202" || !error.code || /fetch|network/i.test(error.message ?? "")) return COULD_NOT_REACH;
    return "Could not remove the kitchen. Try again.";
  }
  const d = data as { ok?: boolean; error?: string } | null;
  if (d?.ok === true) return null;
  if (d?.error !== "orders_open") return "Could not remove the kitchen. Try again.";
  const { count } = await c.from("orders").select("id", { count: "exact", head: true }).eq("kitchen_id", kitchenId).not("status", "in", "(delivered,cancelled)");
  return typeof count === "number" && count > 0 ? `This kitchen has ${count} open ${count === 1 ? "order" : "orders"}. Finish or cancel them first.` : "This kitchen has open orders. Finish or cancel them first.";
}
/** Story 1280: an off kitchen back on; it comes back closed for orders. */
export async function turnKitchenOn(kitchenId: string, c: Client = c0()): Promise<string | null> {
  const { data, error } = await c.rpc("kitchen_turn_on", { p_kitchen: kitchenId });
  if (error) {
    if (error.message?.includes("not_allowed")) return "Only an admin can turn a kitchen on.";
    if (error.code === "PGRST202" || !error.code || /fetch|network/i.test(error.message ?? "")) return COULD_NOT_REACH;
    return "Could not turn the kitchen on. Try again.";
  }
  return (data as { ok?: boolean } | null)?.ok === true ? null : "Could not turn the kitchen on. Try again.";
}
export type OffInfo = { by: string | null; at: string };
export async function offInfoOf(kitchenId: string, c: Client = c0()): Promise<OffInfo | null> {
  try {
    const { data, error } = await c.from("kitchen_active_log").select("by_label, at").eq("kitchen_id", kitchenId).eq("active", false).order("at", { ascending: false }).limit(1);
    if (error || !data?.length) return null;
    return { by: (data[0] as { by_label: string | null }).by_label, at: (data[0] as { at: string }).at };
  } catch { return null; }
}

/** Story 968: an email with no account yet becomes an invite. */
export async function addPerson(email: string, kind: PersonKind, kitchen: string | null, rider?: { name: string; phone: string }, c: Client = c0()): Promise<{ error: string | null; invited: boolean }> {
  const { data, error } = await c.rpc("admin_add_person", { p_email: email.trim(), p_kind: kind, p_kitchen: kind === "kitchen" ? kitchen : null, ...(kind === "rider" && rider ? { p_name: rider.name.trim(), p_phone: rider.phone.replace(/ /g, "") } : {}) });
  return error ? { error: adminMessage(error), invited: false } : { error: null, invited: (data as { invited?: boolean } | null)?.invited === true };
}
export const setRiderDetails = async (user: string, name: string, phone: string, c: Client = c0()) => adminMessage((await c.rpc("admin_set_rider", { p_user: user, p_name: name.trim(), p_phone: phone.replace(/ /g, "") })).error);
export const cancelInvite = async (id: string, c: Client = c0()) => adminMessage((await c.rpc("admin_cancel_invite", { p_id: id })).error);
export const removePerson = async (p: { kind: PersonKind; user_id: string; kitchen_id: string | null }, c: Client = c0()) => adminMessage((await c.rpc("admin_remove_person", { p_kind: p.kind, p_user: p.user_id, p_kitchen: p.kitchen_id })).error);

// ---- the menu (story A3); prices kept in paise ----
export type DishRow = { id: string; name: string; price_paise: number; available: boolean; veg: boolean; category: string | null; image_url: string | null; description?: string | null };
export async function listDishes(kitchenId: string, c: Client = c0()): Promise<DishRow[]> {
  const { data, error } = await c.from("menu_items").select("id, name, price_paise, available, veg, category, image_url, description").eq("kitchen_id", kitchenId).order("sort").order("name");
  if (error) throw error;
  return (data ?? []) as DishRow[];
}
export type DishChange = { name?: string; price_paise?: number; category?: string | null; veg?: boolean; available?: boolean; image_url?: string };
/** A new dish. Native has no photo picker yet, so it goes without a photo (web uploads one when given). */
export const addDish = async (d: { kitchenId: string; name: string; paise: number; veg: boolean; category: string; description?: string }, c: Client = c0()) =>
  adminMessage((await c.from("menu_items").insert({ kitchen_id: d.kitchenId, name: d.name, price_paise: d.paise, veg: d.veg, category: d.category || null, description: d.description?.trim() || null, image_url: null })).error);
export const setDish = async (id: string, change: DishChange, c: Client = c0()) => adminMessage((await c.from("menu_items").update(change).eq("id", id)).error);
export const deleteDish = async (id: string, c: Client = c0()) => adminMessage((await c.from("menu_items").delete().eq("id", id)).error);

// ---- today's orders and numbers (story A4): "today" is the day in India ----
export const LIVE = ["placed", "accepted", "preparing", "ready", "out_for_delivery"];
export const istDayStart = (now: Date): string => { const IST = 330 * 60 * 1000; const local = new Date(now.getTime() + IST); local.setUTCHours(0, 0, 0, 0); return new Date(local.getTime() - IST).toISOString(); };
export type AdminOrderRow = { id: string; kitchen_id: string; status: string; created_at: string; updated_at?: string; total_paise: number; items: { name: string; qty: number; price_paise?: number; extras_paise?: number }[]; address: string; customer_name: string | null; customer_phone: string | null; cancel_reason?: string | null; rider_id?: string | null; money_due_reason?: string | null; money_due_note?: string | null };
/** Today's orders and every live order of an older day. */
export async function listTodayOrders(c: Client = c0()): Promise<AdminOrderRow[]> {
  const base = "id, kitchen_id, status, created_at, updated_at, total_paise, items, address, customer_name, customer_phone, cancel_reason, rider_id, bill";
  const read = (cols: string) => c.from("orders").select(cols).or(`created_at.gte.${istDayStart(new Date())},status.in.(${LIVE.join(",")})`).order("created_at", { ascending: false });
  let { data, error } = await read(`${base}, money_due_reason, money_due_note`);
  if (error) ({ data, error } = await read(base));   // story 1319: a database without the money-due columns still lists the orders
  if (error) throw error;
  return (data ?? []) as unknown as AdminOrderRow[];
}
/** The admin cancels with a reason. */
export const adminCancelOrder = async (id: string, reason: string, c: Client = c0()) => adminMessage((await c.rpc("cancel_order", { p_order: id, p_reason: reason })).error);
export type DayNumbersRow = { kitchen_id: string; kitchen_name: string; orders: number; delivered: number; cancelled: number; cash_paise: number; day?: string };
/** The day's numbers per kitchen (the day_numbers view, today in India). */
export async function dayNumbers(c: Client = c0()): Promise<DayNumbersRow[]> {
  const today = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
  const { data, error } = await c.from("day_numbers").select("day, kitchen_id, kitchen_name, orders, delivered, cancelled, cash_paise").eq("day", today).order("kitchen_name");
  if (error) throw error;
  return (data ?? []) as DayNumbersRow[];
}
