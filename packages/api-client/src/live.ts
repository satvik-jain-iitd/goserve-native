// The apps' real data, from the test server (Supabase). Port of web at 62d2cf4: lib/supabase.ts (the client, the guest
// session, the menu read), lib/menu.ts (the saved copy), lib/hours.ts and lib/area.ts (which kitchen serves a place),
// lib/doorMethods.ts, lib/supportPhone.ts and lib/feeLoaded.ts (the settings a customer reads).
// Live data is on when the build carries the server's address and its public key, and it is not a picture build (the
// Android rig and the previews draw the sample data, so every picture stays the same). Only the test server is ever set
// for these builds: CI checks the address before it builds (.github/scripts/check-settings.sh).
import { createClient, isAuthRetryableFetchError, type SupabaseClient } from "@supabase/supabase-js";

export type KeyValue = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void };

// Expo puts EXPO_PUBLIC_ values into the app when it builds, so they are read by their full names here.
const URL_ = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const KEY_ = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
const PICTURES = process.env.EXPO_PUBLIC_PARITY === "1";
/** The Google web client (the audience the auth server checks on a Google ID token; web VITE_GOOGLE_CLIENT_ID). */
export const googleWebClientId = (): string => process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? "";

/** Real data is used: the server is set and this is not a picture build. */
export const liveOn = (o: { url?: string; key?: string; pictures?: boolean } = {}): boolean =>
  !!(o.url ?? URL_) && !!(o.key ?? KEY_) && !(o.pictures ?? PICTURES);

let client: SupabaseClient | null = null;
let saved: KeyValue | undefined;
let made: { url: string; key: string } | null = null;

/** Where the sign-in is kept on the phone (the app's saved values). Call once, before the first read. */
export function keepSessionIn(store: KeyValue): void { saved = store; client = null; }

/** Point the client at a server (the live check in CI, tests). The apps use the build's own values. */
export function useServer(url: string, key: string): void { made = { url, key }; client = null; }

/** The server the client talks to (its address and public key), for the server's functions (web import.meta.env). */
export const server = (): { url: string; key: string } => ({ url: made?.url ?? URL_, key: made?.key ?? KEY_ });
// The server's functions are reached with fetch; tests hand in their own.
let fetchFn: typeof fetch = (...a) => fetch(...a);
export function useFetch(f: typeof fetch): void { fetchFn = f; }
export const serverFetch: typeof fetch = (...a) => fetchFn(...a);
/** The app's saved values, where the sign-in lives (null before keepSessionIn). */
export const savedValues = (): KeyValue | null => saved ?? null;

export const getClient = (): SupabaseClient => {
  const url = made?.url ?? URL_, key = made?.key ?? KEY_;
  if (!url || !key) throw new Error("The app is not set up: missing Supabase keys.");
  return (client ??= createClient(url, key, {
    auth: { storage: saved, persistSession: !!saved, autoRefreshToken: !!saved, detectSessionInUrl: false },
  }));
};

// Two parts of a screen can ask at the same moment: they share one request, so only one guest user is made (web ensureSession).
let starting: Promise<string> | null = null;
export function ensureSession(c: SupabaseClient = getClient()): Promise<string> {
  starting ??= (async () => {
    const { data } = await c.auth.getSession();
    if (data.session) return data.session.user.id;
    const res = await c.auth.signInAnonymously();
    if (res.error || !res.data.user) throw Object.assign(new Error("Could not connect. Check your internet and try again."), { unreachable: isAuthRetryableFetchError(res.error) });   // CR-0002
    return res.data.user.id;
  })().finally(() => { starting = null; });
  return starting;
}

// ---- the menu (web lib/supabase.ts fetchMenuRows, lib/menu.ts loadMenu) ----

export type Dish = { id: string; name: string; price_paise: number; image_url: string | null; image_credit: string | null; veg?: boolean; category?: string | null; available?: boolean; description?: string | null };
const MENU_TIMEOUT_MS = 4000;   // with a bad network the saved menu should show in seconds, not after the library's retries
export const NO_INTERNET = "No internet. Check your connection and try again.";

export async function fetchMenuRows(kitchenId?: string, c: SupabaseClient = getClient()): Promise<Dish[]> {
  let q = c.from("menu_items").select("id, name, price_paise, image_url, image_credit, veg, category, available, description");   // a sold-out dish comes too, with its flag (story 619)
  if (kitchenId) q = q.eq("kitchen_id", kitchenId);
  const { data, error } = await q.order("name").abortSignal(AbortSignal.timeout(MENU_TIMEOUT_MS));
  if (error) throw error;
  return (data ?? []) as Dish[];
}

export const MENU_KEY = "gs.menu.v1";
const readCopy = (storage: KeyValue, key: string): Dish[] | null => {
  try {
    const s = JSON.parse(storage.getItem(key) ?? "null");
    return Array.isArray(s) && s.length > 0 && s.every((d) => d && typeof d.id === "string" && typeof d.name === "string" && typeof d.price_paise === "number") ? s : null;
  } catch { return null; }
};
export type Loaded = { dishes: Dish[]; fromCache: boolean; slow?: boolean };
export type MenuCopy = { fromCache: boolean; slow: boolean };
/** S25a (web App.tsx 92, MenuScreen.tsx 126): whether the screen shows the saved copy, and why: no connection, or slow. */
export const copyOf = (l: Loaded): MenuCopy => ({ fromCache: l.fromCache, slow: !!l.slow });

/** Web's loadMenu: the server's answer is kept as a copy; with no answer the copy shows (story 48); "No internet" only when
 *  there is neither (story 930: a slow moment keeps the copy with no banner and reads once more). An empty answer is real. */
export async function loadMenu(fetchRows: () => Promise<Dish[]>, storage: KeyValue, key: string = MENU_KEY, opts: { onLater?: (m: Loaded) => void; delayMs?: number; offline?: boolean } = {}): Promise<Loaded> {
  const read = async (): Promise<{ dishes: Dish[] } | { error: unknown }> => { try { return { dishes: await fetchRows() }; } catch (error) { return { error }; } };
  const keep = (dishes: Dish[]): Loaded | null => { if (dishes.length === 0) return null; storage.setItem(key, JSON.stringify(dishes)); return { dishes, fromCache: false }; };
  if (opts.offline) { const s = readCopy(storage, key); if (s) return { dishes: s, fromCache: true }; throw new Error(NO_INTERNET); }
  const first = await read();
  const copy = readCopy(storage, key);
  if ("dishes" in first) return keep(first.dishes) ?? (copy ? { dishes: copy, fromCache: true } : { dishes: [], fromCache: false });
  const later = async (): Promise<Loaded | null> => {
    await new Promise((r) => setTimeout(r, opts.delayMs ?? 1500));
    const second = await read();
    if ("dishes" in second) return keep(second.dishes) ?? (copy ? { dishes: copy, fromCache: false } : { dishes: [], fromCache: false });
    return copy ? { dishes: copy, fromCache: true, slow: true } : null;
  };
  if (copy) { void later().then((m) => { if (m) opts.onLater?.(m); }); return { dishes: copy, fromCache: false }; }
  const again = await later();
  if (again) return again;
  throw new Error(NO_INTERNET);
}

/** S17f-1, web lib/liveMenu.ts 6-15 (d7bd130, story 619): the kitchen's switch and hours (its row) and its dishes follow live.
 *  Any change calls back; the caller reads again (one change often writes two rows: debounce there). Returns stop. */
export function watchMenu(kitchenId: string, onChange: () => void, c: SupabaseClient = getClient()): () => void {
  const channel = c.channel(`menu-${kitchenId}`)
    .on("postgres_changes" as never, { event: "UPDATE", schema: "public", table: "kitchens", filter: `id=eq.${kitchenId}` } as never, onChange)
    .on("postgres_changes" as never, { event: "*", schema: "public", table: "menu_items", filter: `kitchen_id=eq.${kitchenId}` } as never, onChange)
    .subscribe();
  return () => { void c.removeChannel(channel); };
}

// ---- which kitchen serves a place (web lib/hours.ts, lib/area.ts) ----

type Hours = { open: boolean; active: boolean; opens_at?: string | null; closes_at?: string | null };
const minutes = (t: string): number => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
/** India time, whatever the phone's time zone; the switch and `active` can always close a kitchen; hours close it when both are set. */
export function isOpenNow(k: Hours, now: Date): boolean {
  if (!k.open || !k.active) return false;
  if (!k.opens_at || !k.closes_at) return true;
  const here = (now.getUTCHours() * 60 + now.getUTCMinutes() + 330) % 1440;
  const from = minutes(k.opens_at), to = minutes(k.closes_at);
  if (from === to) return true;
  return from < to ? here >= from && here < to : here >= from || here < to;
}
export function insideHours(k: Pick<Hours, "opens_at" | "closes_at">, now: Date): boolean {
  if (!k.opens_at || !k.closes_at) return false;
  return isOpenNow({ open: true, active: true, opens_at: k.opens_at, closes_at: k.closes_at }, now);
}

export type AreaKitchen = { id: string; name: string; pin_codes: string[]; radius_m?: number; synthetic?: boolean; lat: number | null; lng: number | null; phone?: string | null; open: boolean; active: boolean; opens_at?: string | null; closes_at?: string | null };
export type Area = { kind: "ok"; kitchen: AreaKitchen } | { kind: "closed"; id: string; name: string; opens_at: string | null; paused?: true } | { kind: "none" };
/** The kitchen whose menu is loaded (web App.tsx 1012, d7bd1305): the serving kitchen, or a closed one, whose menu shows in grey
 *  with no Add (story 1160). No kitchen: none. */
export const menuKitchenId = (area: Area | null | undefined): string | null =>
  area?.kind === "ok" ? area.kitchen.id : area?.kind === "closed" ? area.id : null;
/** The kitchen's name, open or closed (web App.tsx 1002). No kitchen: none, so the screen keeps its own. */
export const kitchenNameOf = (area: Area | null | undefined): string | null =>
  area?.kind === "ok" ? area.kitchen.name : area?.kind === "closed" ? area.name : null;
const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180;
const metresApart = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => 2 * R * Math.asin(Math.sqrt(Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2));
/** Story 1102: a kitchen serves a place when it lists the pin code, or the place is inside its radius (3 km when not set). */
export const servesPlace = (k: AreaKitchen, pin: string, from?: { lat: number; lng: number }): boolean =>
  k.pin_codes.includes(pin) || (!!from && k.lat !== null && k.lng !== null && metresApart(from, { lat: k.lat, lng: k.lng }) <= (k.radius_m ?? 3000));

/** S17f-3, web lib/area.ts 36-40 (d7bd130): the area as it stands now. An open kitchen whose hours ended, or whose switch went
 *  off, reads closed (paused while still inside its hours), with no new read. */
export function shownArea(area: Area | null, now: Date): Area | null {
  if (area?.kind !== "ok" || isOpenNow(area.kitchen, now)) return area;
  const k = area.kitchen;
  return { kind: "closed", id: k.id, name: k.name, opens_at: k.opens_at ?? null, ...(insideHours(k, now) ? { paused: true as const } : {}) };
}
export function chooseKitchen(kitchens: AreaKitchen[], pin: string, from?: { lat: number; lng: number }, now: Date = new Date()): Area {
  const serving = kitchens.filter((k) => servesPlace(k, pin, from)).sort((a, b) => a.name.localeCompare(b.name));
  if (serving.length === 0) return { kind: "none" };
  const open = serving.filter((k) => isOpenNow(k, now));
  if (open.length === 0) {
    const first = serving[0];
    const paused = serving.some((k) => k.active && insideHours(k, now));
    return { kind: "closed", id: first.id, name: first.name, opens_at: first.opens_at ?? null, ...(paused ? { paused: true as const } : {}) };
  }
  const d = (k: AreaKitchen) => (from && k.lat !== null && k.lng !== null ? (k.lat - from.lat) ** 2 + (k.lng - from.lng) ** 2 : Infinity);
  return { kind: "ok", kitchen: [...open].sort((a, b) => d(a) - d(b))[0] };
}

export async function fetchKitchens(c: SupabaseClient = getClient()): Promise<AreaKitchen[]> {
  const { data, error } = await c.from("kitchens").select("id, name, phone, pin_codes, radius_m, lat, lng, open, active, opens_at, closes_at, synthetic");
  if (error) throw error;
  return (data ?? []) as AreaKitchen[];
}
/** S29c, web App.tsx 1004-1011 (d7bd130, story 1589): each kitchen's name by its id, for the orders list. Null when the read
 *  failed (the list then names the place's kitchen only). */
export async function kitchenNamesOf(c: Pick<SupabaseClient, "from"> = getClient()): Promise<Record<string, string> | null> {
  try {
    const { data, error } = await c.from("kitchens").select("id, name");
    if (error || !Array.isArray(data)) return null;
    return Object.fromEntries((data as { id: string; name: string }[]).map((k) => [k.id, k.name]));
  } catch { return null; }
}

// ---- the settings a customer reads ----

export type DoorMethod = "cash" | "upi_door";
/** The ways to pay at the door that Admin has on, in the bill's order. A failed read is an empty list (web fetchDoorMethods). */
export async function fetchDoorMethods(c: SupabaseClient = getClient()): Promise<DoorMethod[]> {
  try {
    const { data, error } = await c.rpc("payment_methods_on");
    const on = Array.isArray(data) ? data : [];
    return error ? [] : (["cash", "upi_door"] as DoorMethod[]).filter((id) => on.includes(id));
  } catch { return []; }
}
/** GoServe's support number when Admin set one (web readSupportPhone). */
export async function readSupportPhone(c: SupabaseClient = getClient()): Promise<string | null> {
  const { data, error } = await c.rpc("support_phone");
  if (error) throw error;
  return typeof data === "string" && /^[6-9]\d{9}$/.test(data) ? data : null;
}
export type LoadedFee = { amount_paise: number; as_of: string };
/** The delivery fee once per session, with the server's time it was read (web readFee); null when the read fails or is late. */
export async function readFee(c: SupabaseClient = getClient(), timeoutMs = 4000): Promise<LoadedFee | null> {
  const read = (async () => {
    const { data, error } = await c.rpc("delivery_fee_at_v1", { p_as_of: null });
    return error || !data || !Number.isInteger(data.amount_paise) || typeof data.as_of !== "string" ? null : { amount_paise: data.amount_paise as number, as_of: data.as_of as string };
  })().catch(() => null);
  return await Promise.race([read, new Promise<null>((r) => setTimeout(() => r(null), timeoutMs))]);
}
