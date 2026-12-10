// The bill and the order on the test server. Port of web at 62d2cf4: lib/quote.ts (POST /quote, the only bill math),
// lib/ordersV2.ts (POST /orders, story 590/940/1580), lib/errorLines.ts customerLine for "place" (story 659: the
// server's words never reach the screen), lib/profile.ts saveProfile, lib/area.ts openingClock.
import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureSession, getClient, server, serverFetch, shownArea, type Area } from "./live";
import { ensureCustomerSession, SessionEnded } from "./liveAuth";

export type Offer = { code: string; title: string; saves_paise: number };
export type Alternative = { menu_item_id: string; name: string; price_paise: number; discount_paise: number };
export type Quote = {
  item_total_paise: number; fees: { delivery_paise: number; packaging_paise: number; total_paise: number };
  discount_paise: number; coupon: { code: string; title: string } | null; tax_paise: number; tax_mode: "inclusive" | "exclusive"; to_pay_paise: number; offers: Offer[];
  lines?: { menu_item_id: string; name: string; qty: number; unit_paise: number; line_paise: number }[];
  early_friend_paise?: number; swap_discount_paise?: number; swaps?: { from: string; to: string; discount_paise: number }[];
};
export type QuoteResult = { ok: true; quote: Quote } | { ok: false; error: string; message: string; alternative?: Alternative | null };
export type Line = { menu_item_id: string; qty: number; swap?: boolean };

const bearer = async () => (await getClient().auth.getSession()).data.session?.access_token ?? server().key;

/** Story 588: the bill from POST /quote. A quote that cannot be had leaves the Bill as it was. */
export async function fetchQuote(input: { kitchenId: string; pin: string; items: Line[]; code: string | null; none?: boolean; feeAsOf?: string | null }): Promise<QuoteResult> {
  try {
    const { url, key } = server();
    const res = await serverFetch(`${url}/functions/v1/quote`, {
      method: "POST", headers: { "content-type": "application/json", apikey: key, authorization: `Bearer ${await bearer()}` },
      body: JSON.stringify({ kitchen_id: input.kitchenId, lines: input.items.map((i) => ({ ...i, option_ids: [] })), address: { pin_code: input.pin }, ...(input.feeAsOf ? { fee_as_of: input.feeAsOf } : {}), ...(input.code ? { coupon_code: input.code } : {}), ...(input.none ? { no_coupon: true } : {}) }),
    });
    const a = await res.json().catch(() => null);
    if (res.ok && a?.ok && Number.isInteger(a.to_pay_paise)) return { ok: true, quote: { ...a, offers: Array.isArray(a.offers) ? a.offers : [] } };
    if (a?.ok === false && typeof a.error === "string" && typeof a.message === "string") return { ok: false, error: a.error, message: a.message, ...(a.alternative !== undefined ? { alternative: a.alternative } : {}) };
    return { ok: false, error: "unavailable", message: "The price is not available. Try again." };   // story 1766: reached, but no price
  } catch {
    return { ok: false, error: "network", message: "Could not reach GoServe. Try again." };
  }
}

// ---- the lines a customer reads (web lib/errorLines.ts) ----
export const NO_INTERNET = "No internet. Check your internet and try again.";
const BILL = "Something in the bill did not go through. Check it and try again.";
const NOT_PLACED = "Something went wrong. Your order was not placed and nothing was charged. Please try again.";
const TRY_LATER = "We could not place your order. Nothing was charged. Try again in a minute.";
export const SIGN_IN_LINE = "Your sign-in ended. Sign in again to place your order.";
export const PRICE_CHANGED_LINE = "The price changed. Check the new total, then tap Place order.";
const PLACE_LINES: Record<string, string> = {
  not_served: "We do not deliver to this place yet. Choose another address.",
  point_required: "Set your place on the map, then place the order.",
  invalid_address: "Add a delivery address.",
  empty_order: "Your bag is empty. Add a dish, then place the order.",
  sold_out: BILL, dish_sold_out: BILL, unknown_dish: BILL, invalid_quantity: BILL, unknown_option: BILL, option_group_max: BILL, option_group_min: BILL, option_unavailable: BILL, invalid_request: BILL,
  coupon_invalid: "That code is not valid. Remove it or pick another.",
  price_changed: PRICE_CHANGED_LINE,
  unauthorized: SIGN_IN_LINE,
  order_unavailable: TRY_LATER, quote_unavailable: TRY_LATER, internal_error: TRY_LATER,
};
export const openingClock = (t: string): string => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
/** The menu's closed state (web lib/area.ts closedCopy, d7bd1305, story #619): the one fact and the one next step. A kitchen
 *  switched off (paused), or with no opening time, has no time to name. */
export const closedCopy = (opensAt: string | null, paused = false): { main: string; sub: string } =>
  opensAt && !paused
    ? { main: `Kitchen closed. Opens at ${openingClock(opensAt)}.`, sub: `Order from ${openingClock(opensAt)}.` }
    : { main: "Kitchen closed.", sub: "Please look again soon." };
/** The words the menu shows while the place's kitchen is closed; none while it is open or unknown (S17c). */
export const closedWordsOf = (area: Area | null | undefined): { main: string; sub: string } | null =>
  area?.kind === "closed" ? closedCopy(area.opens_at, area.paused === true) : null;
/** S25b, web lib/browse.ts 19 openTill and App.tsx 1291 (d7bd130): the menu's "Open till 10:30 pm", for an open kitchen with a
 *  closing time, as it stands now (shownArea); nothing otherwise. */
export const openTextOf = (area: Area | null | undefined, now: Date): string => {
  const a = shownArea(area ?? null, now);
  return a?.kind === "ok" && a.kitchen.closes_at ? `Open till ${openingClock(a.kitchen.closes_at)}` : "";
};
/** One line of ours for a refusal of Place order. */
export function placeLine(code: string, message: string, opensAt?: string | null, status?: number): string {
  if (code === "kill_switch") return "Orders are paused. Please try again soon.";
  if (code === "kitchen_closed") return opensAt ? `The kitchen closed just now. It opens at ${openingClock(opensAt)}.` : "The kitchen closed just now. Check back later.";
  if (code === "zone_closed") return "We are very busy right now. Please try again in a few minutes.";
  if (code === "instructions_too_long") return "Keep the note to 200 characters.";
  if (code === "session_order_cap") return "That is the most orders one phone can place today.";
  return PLACE_LINES[code] ?? (status === 401 ? SIGN_IN_LINE : status !== undefined && status >= 500 ? TRY_LATER : message === "The order is not valid." || message === "The order is missing something." ? BILL : NOT_PLACED);
}

export class PlaceError extends Error { constructor(message: string, public code: string) { super(message); } }
/** FND-0189, web App.tsx 769-790 and lib/orders.ts 69-71 (d7bd1305): a refused staff step shows the server's own line (or the
 *  no-internet line); already_done means an earlier tap went through, so it is no error (null). Anything else: web's general line. */
export const refusalLine = (e: unknown): string | null =>
  e instanceof PlaceError && e.code === "already_done" ? null : e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.";
export class PriceChanged extends Error { constructor(public quote: Quote) { super(PRICE_CHANGED_LINE); } }

// ---- the profile the kitchen and the rider read (web lib/profile.ts) ----
export async function saveProfile(userId: string, p: { name: string; phone: string; address: string; pin: string | null }, c: SupabaseClient = getClient()): Promise<boolean> {
  const { error } = await c.from("customers").upsert({ user_id: userId, name: p.name.trim() || null, phone: p.phone, address: p.address.trim(), pin_code: p.pin, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  return !error;
}

// ---- Place order (web lib/ordersV2.ts) ----
/** Story 1580: the token signs in first when the phone has no session, so the order never carries the public key. Story 1586: in the customer app a lost real sign-in throws SessionEnded. */
export async function userToken(customer = true): Promise<string> {
  await (customer ? ensureCustomerSession() : ensureSession());
  const t = (await getClient().auth.getSession()).data.session?.access_token;
  if (!t) throw new Error("Could not connect. Check your internet and try again.");
  return t;
}
/** After a 401: "same" = the refresh kept the user (retry); "guest" = a new guest was made (save the profile, then retry); "gone" = nothing to retry with. */
export async function renewSession(customer = true): Promise<"same" | "guest" | "gone"> {
  const c = getClient();
  const old = (await c.auth.getSession()).data.session;
  const { data, error } = await c.auth.refreshSession();
  if (!error && data.session && data.session.user.id === old?.user.id) return "same";
  if (error?.name === "AuthRetryableFetchError") return "gone";
  if (customer && old && !old.user.is_anonymous) throw new SessionEnded();
  if (!old?.user.is_anonymous) return "gone";
  await c.auth.signOut({ scope: "local" });
  await (customer ? ensureCustomerSession() : ensureSession());
  return "guest";
}

export type PlacedOrder = { id: string; status: string; total_paise: number; updated_at: string; paid_by: string | null; bill: Record<string, unknown> | null };
export type PlaceInput = { kitchenId: string; pin: string; items: Line[]; address: string; key: string; expectedPaise: number; feeAsOf?: string | null; code: string | null; none: boolean; drop: { lat: number; lng: number }; instructions?: string };

/** POST /orders with the price the customer saw: a different server price answers 409 with the new quote, and nothing is ordered. */
export async function placeOrder(input: PlaceInput, o: { token?: () => Promise<string>; renew?: () => Promise<boolean> } = {}): Promise<{ order: PlacedOrder; created: boolean }> {
  const { url, key } = server();
  const token = o.token ?? (() => userToken(true));
  const send = async () => serverFetch(`${url}/functions/v1/orders`, {
    method: "POST", headers: { "content-type": "application/json", apikey: key, authorization: `Bearer ${await token()}` },
    body: JSON.stringify({ kitchen_id: input.kitchenId, lines: input.items.map((i) => ({ ...i, option_ids: [] })), address: { pin_code: input.pin, text: input.address.trim(), lat: input.drop.lat, lng: input.drop.lng },
      ...(input.feeAsOf ? { fee_as_of: input.feeAsOf } : {}), ...(input.code ? { coupon_code: input.code } : {}), ...(input.none ? { no_coupon: true } : {}), idempotency_key: input.key, expected_to_pay_paise: input.expectedPaise, ...(input.instructions?.trim() ? { instructions: input.instructions.trim() } : {}) }),
  });
  let res: Response;
  try {
    res = await send();
    if (res.status === 401 && o.renew && await o.renew()) res = await send();   // renew once, retry once; the same key makes it one order
  } catch (e) {
    if (e instanceof SessionEnded) throw e;
    throw new PlaceError(NO_INTERNET, "network");
  }
  const a = await res.json().catch(() => null);
  if (res.ok && a?.ok && a.order?.id) {
    const x = a.order;
    return { order: { id: x.id, status: x.status, total_paise: x.total_paise, updated_at: x.created_at, paid_by: null, bill: x.bill && typeof x.bill === "object" ? x.bill : null }, created: a.created === true };
  }
  if (res.status === 409 && a?.error === "price_changed" && a.quote && Number.isInteger(a.quote.to_pay_paise)) throw new PriceChanged({ ...a.quote, offers: Array.isArray(a.quote.offers) ? a.quote.offers : [] });
  const code = typeof a?.error === "string" ? a.error : "unknown";
  throw new PlaceError(placeLine(code, typeof a?.message === "string" ? a.message : "", a?.opens_at, res.status), code);
}
