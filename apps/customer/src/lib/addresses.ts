// The address flow's pure helpers: port of web origin/main:app/src/lib/{addresses,pinMap,locate,area}.ts (ac13c7ab).
// No backend here: the saved rows live in App's memory. Owner rule: no distance words (distanceWord, the "km from" strips) are ported.
import { KITCHEN_HUB, haversineDistanceKm } from "@goserve/shared-utils";

export type Place = { lat: number; lng: number };
export type SavedAddress = { id: string; label: string; address: string; pin: string; lat: number | null; lng: number | null; last_used_at: string; house?: string | null; landmark?: string | null };
/** A past search or a found place. `served`: a kitchen delivers there (web's place hit); unknown when not asked. */
export type Recent = { id: string; name: string; address: string; pin: string; lat: number; lng: number; served?: boolean };
export type Looked = { address: string; pin: string | null };
/** What the details step hands to the save (web PinMapScreen `Saved`). */
export type Saved = { pin: string; address: string; label: string; from: Place; house: string; landmark: string; area: string; pinTyped: boolean };

export const isPin = (text: string): boolean => /^\d{6}$/.test(text);
export const hasPoint = (a: Pick<SavedAddress, "lat" | "lng">): boolean => a.lat !== null && a.lng !== null;
const byUsed = (a: SavedAddress, b: SavedAddress) => b.last_used_at.localeCompare(a.last_used_at);
/** The row used last; null for an empty list. */
export const lastUsed = (list: SavedAddress[]): SavedAddress | null => [...list].sort(byUsed)[0] ?? null;

// Story 1608 (web lib/addresses.ts at 62d2cf4): which saved address the phone is at. The distance is only used inside
// this choice; the customer never sees a distance (owner rule), only the word "here" on that one row.
const R = 6_371_000;
/** Metres between two points (haversine: right to a metre or so over the distances that matter here). */
export const distanceM = (a: Place, b: Place): number => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};
/** The start value of web's setting address_near_m: how near the phone must be to a saved address for it to be "here". */
export const NEAR_M = 100;
/** The phone's place, with how sure the phone is of it (metres), when it says. */
export type Spot = Place & { accuracy?: number | null };
const TIE_M = 5;
/** The saved row the phone is at: within `near` metres (the phone's own doubt counts, up to `near`), the nearest. Rows
 *  within 5 m of the nearest are as near as each other: the one used last wins, then the id. */
export const hereRow = (list: SavedAddress[], at: Spot, near: number): SavedAddress | null => {
  const slack = Math.min(at.accuracy ?? 0, near);
  const inside = list.filter(hasPoint).map((a) => ({ a, m: distanceM(at, { lat: a.lat as number, lng: a.lng as number }) })).filter((x) => x.m - slack <= near);
  const least = Math.min(...inside.map((x) => x.m));
  return inside.filter((x) => x.m - least <= TIE_M).sort((x, y) => byUsed(x.a, y.a) || x.a.id.localeCompare(y.a.id))[0]?.a ?? null;
};

// Web lib/locate.ts at 62d2cf4 (stories 1526, 1530, 1989, 1995): why the phone did not give its place, and the true words for each cause.
// The browser's error code says which it is: 1 not allowed for this app, 2 the phone's location is off or gives no fix, 3 too slow.
// Code 1 says "blocked" only when the app's permission is denied for good (settings are the one way left). After a plain "no" to the
// phone's popup the phone can still ask, so it says that ("refused"). When the app cannot tell, the words are true for both ("either",
// then "again" on the next tap). "switchOff": the app read the phone's own switch, so it says it for sure.
export type LocWhy = "ask" | "denied" | "still" | "off" | "slow" | "none" | "either" | "again" | "refused" | "switchOff";
const WORDS: Record<LocWhy, [string, string]> = {
  ask: ["We can't see where you are right now", "Tap Use current location"],
  denied: ["Location is blocked for GoServe", "Allow location for GoServe in settings"],
  still: ["Still blocked for GoServe", "Allow location for GoServe in settings"],
  off: ["Your phone's location may be off", "Turn it on"],
  slow: ["Your phone has not found you yet", "Try again"],
  none: ["We could not find where you are", "Try again"],
  either: ["Location is off or not allowed", "Turn on location and allow GoServe in settings"],
  again: ["Still no location for GoServe", "Turn on location and allow GoServe in settings"],
  refused: ["You did not allow location", "Allow it when your phone asks"],
  switchOff: ["Your phone's location is off", "Turn it on"],
};
/** The true words for a cause: the fact, and the way out. `out` is the other way this screen offers ("search above"). */
export const locWords = (why: LocWhy, out: string): { title: string; sub: string } => ({ title: WORDS[why][0], sub: `${WORDS[why][1]}, or ${out}.` });
export const locLine = (why: LocWhy, out: string): string => { const w = locWords(why, out); return `${w.title}. ${w.sub}`; };
export const locWhy = (e: unknown, before?: LocWhy | null): LocWhy => {
  const { code, state, app, switchOff } = (e ?? {}) as { code?: unknown; state?: unknown; app?: unknown; switchOff?: unknown };
  if (switchOff === true) return "switchOff";
  if (code === 1 && state === "denied") return before === "denied" || before === "still" ? "still" : "denied";
  if (code === 1 && app === true && state === "prompt") return "refused";
  if (code === 1 && state !== "granted") return before === "either" || before === "again" ? "again" : "either";
  return code === 1 || code === 2 ? "off" : code === 3 ? "slow" : "none";
};

/**
 * What a tap needs from the phone. Web's Play app asks Android through a bridge (locationState, askLocation, locationOn);
 * the native app asks expo-location the same three questions. `inShell` false is a browser: it has no ask of its own.
 */
export type LocShell = {
  inShell: boolean;
  /** "granted", "denied" (settings are the one way left) or "prompt" (the phone can still ask). */
  state: () => Promise<string | null>;
  ask: () => Promise<string | null>;
  /** The phone's own location switch: "on", "off" or "unknown". */
  on: () => Promise<string | null>;
  /** One read. Rejects with { code: 3 } when no fix came in time, { code: 2 } when the phone gives none, { code: 1 } when not allowed. */
  read: (timeoutMs: number) => Promise<Spot>;
};

type Geo = { getCurrentPosition: (ok: (p: { coords: { latitude: number; longitude: number } }) => void, no: (e: unknown) => void, o?: object) => void };
const grant = (p: { granted?: boolean; canAskAgain?: boolean } | null | undefined): string => (p?.granted ? "granted" : p?.canAskAgain === false ? "denied" : "prompt");

/** The phone as it is: a browser's geolocation when there is one (the web build of this app), expo-location on a phone. */
export const phoneShell = (): LocShell => {
  const nav = (globalThis as { navigator?: { geolocation?: Geo; permissions?: { query: (q: { name: string }) => Promise<{ state: string }> } } }).navigator;
  const geo = nav?.geolocation;
  if (geo) {
    const state = async () => { try { return (await nav?.permissions?.query({ name: "geolocation" }))?.state ?? null; } catch { return null; } };
    return {
      inShell: false, state, ask: state, on: async () => "unknown",
      read: (timeout) => new Promise((ok, no) => geo.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), no, { enableHighAccuracy: false, timeout, maximumAge: 60_000 })),
    };
  }
  const loc = () => import("expo-location");
  return {
    inShell: true,
    state: async () => { try { return grant(await (await loc()).getForegroundPermissionsAsync()); } catch { return null; } },
    ask: async () => { try { return grant(await (await loc()).requestForegroundPermissionsAsync()); } catch { return null; } },
    on: async () => { try { return (await (await loc()).hasServicesEnabledAsync()) ? "on" : "off"; } catch { return "unknown"; } },
    read: async (timeout) => {
      let Loc: typeof import("expo-location");
      try { Loc = await loc(); } catch { throw {}; }   // no location code in this build: no cause is claimed
      try {
        const last = await Loc.getLastKnownPositionAsync({ maxAge: 60_000 });   // web: a fix up to a minute old is used
        if (last) return { lat: last.coords.latitude, lng: last.coords.longitude, accuracy: last.coords.accuracy };
      } catch { /* no kept fix: read a new one */ }
      let timer: ReturnType<typeof setTimeout> | undefined;
      const late = new Promise<never>((_, no) => { timer = setTimeout(() => no({ code: 3 }), timeout); });
      try {
        const p = await Promise.race([Loc.getCurrentPositionAsync({ accuracy: Loc.Accuracy.Balanced }), late]);
        return { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
      } catch (e) {
        throw (e as { code?: unknown } | null)?.code === 3 ? e : { code: 2 };
      } finally {
        clearTimeout(timer);
      }
    },
  };
};

/**
 * A tap's read of the phone: every screen's "Use my current location" comes here (web lib/locate.ts currentPlace).
 * On a phone the app asks first; with no yes, nothing is read, and the "no" carries the state so the words are true.
 * Allowed but the phone's switch is off: said for sure, and the read that can only fail is skipped.
 * No fix in time with location on is often only a slow first fix, so it reads once more (5 s) before it gives up.
 */
export const currentPlace = async (shell: LocShell = phoneShell()): Promise<Spot> => {
  if (shell.inShell && (await shell.state()) !== "granted" && (await shell.ask()) !== "granted") throw { code: 1, state: (await shell.state()) ?? "unknown", app: true };
  if (shell.inShell && (await shell.on()) === "off") throw { code: 2, switchOff: true };
  const code = (e: unknown) => (e as { code?: unknown } | null)?.code;
  return shell.read(10_000)
    .catch((e) => (code(e) === 3 ? shell.read(5_000) : Promise.reject(e)))
    .catch(async (e) => Promise.reject(code(e) === 1 ? { code: 1, state: (await shell.state()) ?? "unknown" } : e));
};

export const HUB: Place = { lat: KITCHEN_HUB.latitude, lng: KITCHEN_HUB.longitude };
// ponytail: no geocoder in native. Only the kitchen's own point (Boring Road, Patna 800001) has known words; any other point
// gives null and the customer types the area and the pin code himself. Upgrade: the geocode function the web calls (lib/locate findAddress).
export const lookAt = (p: Place): Looked | null =>
  haversineDistanceKm({ latitude: p.lat, longitude: p.lng }, KITCHEN_HUB) < 0.05 ? { address: "Boring Road, Patna", pin: "800001" } : null;

// Web lib/pinMap.ts: the words of the pin card.
export const cardWords = (address: string | null): { name: string; rest: string } => {
  const parts = (address ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  return parts.length === 0 ? { name: "Pin on the map", rest: "" } : { name: parts[0], rest: parts.slice(1).join(", ") };
};
/** Web lib/pinMap.ts stripsFor: the coloured lines on the pin card. The far line first (past 2 km from where the phone is,
 *  never a distance: rule 30), then whether a kitchen serves the pin. At most two. `served` null: not known yet, no line. */
export type Strip = { kind: "ready" | "warn" | "error"; text: string };
export const FAR_FROM_PHONE_M = 2_000;
export function pinStrips(o: { served: boolean | null; here: Place | null; pin: Place }): Strip[] {
  const out: Strip[] = [];
  if (o.here && distanceM(o.here, o.pin) > FAR_FROM_PHONE_M) out.push({ kind: "warn", text: "Far from your current location" });
  if (o.served === true) out.push({ kind: "ready", text: "We deliver here" });
  else if (o.served === false) out.push({ kind: "error", text: "Not in our area yet" });
  return out.slice(0, 2);
}
/** What the rider reads: the house, a landmark as "near ...", then the words the pin gave. Empty parts are left out. */
export const addressText = (house: string, landmark: string, words: string): string => {
  const near = landmark.trim().replace(/^near\s+(?=\S)/i, "").trim();
  return [house.trim(), near ? `near ${near}` : "", words.trim()].filter(Boolean).join(", ");
};
/** What Edit puts in the box and the landmark. An older row has only the joined text: all of it before the words of the pin goes in the box. */
export function boxOf(saved: { address: string; house?: string | null; landmark?: string | null }, words: string): { house: string; landmark: string } {
  if (saved.house) return { house: saved.house, landmark: saved.landmark ?? "" };
  const w = words.trim();
  const text = saved.address.trim();
  return { house: w && text.endsWith(`, ${w}`) ? text.slice(0, -(w.length + 2)) : text, landmark: "" };
}

/** The details sheet's check (web DetailsSheet `ready` and its reason line). null: Save can work. */
export const detailsReason = (d: { house: string; label: string; area: string; pin: string; needArea: boolean; recent?: boolean }): string | null =>
  d.house.trim().length < 1 ? "Add your house or flat number."
    : d.needArea && d.area.trim().length < 2 ? "Add the area or street."
    : !isPin(d.pin) ? "Add a 6 digit pin code."
    : !d.recent && (d.label.length < 1 || d.label.length > 30) ? "Choose a name for this place."
    : null;

/** Deliver to: typing filters the rows by their words. */
/** Web lib/placeSearch.ts: the words before the match, the match, and the words after (the match is drawn bold). */
export const splitMatch = (text: string, q: string): [string, string, string] => {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  return i < 0 ? [text, "", ""] : [text.slice(0, i), text.slice(i, i + q.length), text.slice(i + q.length)];
};
export const matchRows = <T,>(rows: T[], query: string, words: (r: T) => string): T[] => {
  const q = query.trim().toLowerCase();
  return q ? rows.filter((r) => words(r).toLowerCase().includes(q)) : rows;
};
/** Deliver to: the box for a place that is not a saved one, or why the phone was not found. null: no box. */
export const goingBox = (why: LocWhy | null, current: string | null): { title: string; sub: string; here: boolean } | null => {
  // web DeliverToScreen (story 1734): the blocked causes keep the short line; the others say their own way out
  if (why) { const f = locWords(why, "search above"); return { title: f.title, sub: why === "denied" || why === "still" || why === "either" || why === "again" ? "Turn it on in settings, or search above." : f.sub, here: false }; }
  return current ? { title: "Where you are now", sub: current, here: true } : null;
};
