// The address flow's pure helpers: port of web origin/main:app/src/lib/{addresses,pinMap,locate,area}.ts (ac13c7ab).
// No backend here: the saved rows live in App's memory. Owner rule: no distance words (distanceWord, the "km from" strips) are ported.
import { KITCHEN_HUB, haversineDistanceKm } from "@goserve/shared-utils";

export type Place = { lat: number; lng: number };
export type SavedAddress = { id: string; label: string; address: string; pin: string; lat: number | null; lng: number | null; last_used_at: string; house?: string | null; landmark?: string | null };
export type Recent = { id: string; name: string; address: string; pin: string; lat: number; lng: number };
export type Looked = { address: string; pin: string | null };
/** What the details step hands to the save (web PinMapScreen `Saved`). */
export type Saved = { pin: string; address: string; label: string; from: Place; house: string; landmark: string; area: string; pinTyped: boolean };

export const isPin = (text: string): boolean => /^\d{6}$/.test(text);
export const hasPoint = (a: Pick<SavedAddress, "lat" | "lng">): boolean => a.lat !== null && a.lng !== null;
/** The row used last; null for an empty list. */
export const lastUsed = (list: SavedAddress[]): SavedAddress | null => [...list].sort((a, b) => b.last_used_at.localeCompare(a.last_used_at))[0] ?? null;

// Web lib/locate.ts: why the phone did not give its place, and the true words for each cause.
export type LocWhy = "ask" | "denied" | "still" | "off" | "slow" | "none";
const WORDS: Record<LocWhy, [string, string]> = {
  ask: ["We can't see where you are right now", "Tap Use current location"],
  denied: ["Location is off or blocked", "Turn on location in your phone settings"],
  still: ["Still off or blocked", "Turn on location in your phone's settings"],
  off: ["Your phone's location is off", "Turn it on"],
  slow: ["Finding you is taking too long", "Try again"],
  none: ["We could not find where you are", "Try again"],
};
export const locWords = (why: LocWhy, out: string): { title: string; sub: string } => ({ title: WORDS[why][0], sub: `${WORDS[why][1]}, or ${out}.` });
export const locLine = (why: LocWhy, out: string): string => { const w = locWords(why, out); return `${w.title}. ${w.sub}`; };
export const locWhy = (e: unknown, before?: LocWhy | null): LocWhy => {
  const code = (e as { code?: unknown } | null)?.code;
  return code === 1 ? (before === "denied" || before === "still" ? "still" : "denied") : code === 3 ? "slow" : code === 2 ? "off" : "none";
};

type Geo = { getCurrentPosition: (ok: (p: { coords: { latitude: number; longitude: number } }) => void, no: (e: unknown) => void, o?: object) => void };
// The phone's place, once. The web build asks the browser; a phone asks expo-location. A "no" to the permission reads as cause 1 (blocked),
// any other failure as cause 2 (off, or no fix), the same causes the browser gives.
export const currentPlace = async (): Promise<Place> => {
  const geo = (globalThis as { navigator?: { geolocation?: Geo } }).navigator?.geolocation;
  if (geo) return new Promise((ok, no) => geo.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), no, { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 }));
  let Loc: typeof import("expo-location");
  try { Loc = await import("expo-location"); } catch { throw {}; }
  if (!(await Loc.requestForegroundPermissionsAsync()).granted) throw { code: 1 };
  try { const p = await Loc.getCurrentPositionAsync({ accuracy: Loc.Accuracy.Balanced }); return { lat: p.coords.latitude, lng: p.coords.longitude }; } catch { throw { code: 2 }; }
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
export const matchRows = <T,>(rows: T[], query: string, words: (r: T) => string): T[] => {
  const q = query.trim().toLowerCase();
  return q ? rows.filter((r) => words(r).toLowerCase().includes(q)) : rows;
};
/** Deliver to: the box for a place that is not a saved one, or why the phone was not found. null: no box. */
export const goingBox = (why: LocWhy | null, current: string | null): { title: string; sub: string; here: boolean } | null => {
  if (why) { const f = locWords(why, "search above"); return { title: f.title, sub: why === "denied" || why === "still" ? "Turn it on in settings, or search above." : f.sub, here: false }; }
  return current ? { title: "Where you are now", sub: current, here: true } : null;
};
