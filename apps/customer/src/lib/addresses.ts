// The address flow's pure helpers: port of web origin/main:app/src/lib/{addresses,pinMap,locate,area}.ts (ac13c7ab).
// No backend here: the saved rows live in App's memory. Owner rule: no distance words (distanceWord, the "km from" strips) are ported.
import { KITCHEN_HUB, haversineDistanceKm, locWords, phoneShell, type LocShell, type LocWhy } from "@goserve/shared-utils";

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
/** P1-19: may the box check run now? Once per app open, on the menu, after setup; a live build waits for the saved rows. */
export const mayLookWhere = (s: { looked: boolean; pin: string | null; step: string; screen: string; live: boolean; loaded: boolean }): boolean =>
  !s.looked && !!s.pin && s.step === "done" && s.screen === "home" && (!s.live || s.loaded);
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

// Why the phone did not give its place, the true words, and the read itself now live in shared-utils (phonePlace.ts),
// so the admin's kitchen pin uses the same; they are passed on here for this app's screens and tests.
export { locWords, locLine, locWhy, phoneShell, currentPlace, type LocWhy, type LocShell } from "@goserve/shared-utils";

/** Web story 1548 (asked.ts): a fix rougher than this raises no box. */
export const ROUGH_M = 1000;
/**
 * Web story 1548 (App.tsx follow): the box "Where should we deliver?" asks only when the phone is far from every known
 * place: every saved row with a point, and the place this phone holds. The phone's own doubt counts as near. A rough fix
 * asks nothing. ponytail: web also counts confirmed recents and remembers answered spots for the day; native has neither,
 * so it asks at most once per app open. Upgrade: port web lib/asked.ts when native keeps confirmed recents.
 */
export const askWhere = (at: Spot, saved: SavedAddress[], held: Place | null, near: number): boolean => {
  const slack = at.accuracy ?? 0;
  if (slack > ROUGH_M) return false;
  const close = (p: Place) => distanceM(at, p) - slack <= near;
  return !saved.some((a) => hasPoint(a) && close({ lat: a.lat as number, lng: a.lng as number })) && !(held && close(held));
};
/** The phone's place on open, with no ask: only when the phone already said yes. Any failure: null (the place stays). */
export const quietPlace = async (shell: LocShell = phoneShell()): Promise<Spot | null> => {
  try {
    if ((await shell.state()) !== "granted") return null;
    return await shell.read(10_000);
  } catch { return null; }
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
export type Strip = { kind: "ready" | "warn" | "error" | "check"; text: string };   // check: N-40 (CR-0036), the place is being checked
export const FAR_FROM_PHONE_M = 2_000;
export function pinStrips(o: { served: boolean | null; here: Place | null; pin: Place }): Strip[] {
  const out: Strip[] = [];
  if (o.here && distanceM(o.here, o.pin) > FAR_FROM_PHONE_M) out.push({ kind: "warn", text: "Far from your current location" });
  if (o.served === true) out.push({ kind: "ready", text: "We deliver here" });
  else if (o.served === false) out.push({ kind: "error", text: "Not in our area yet" });
  return out.slice(0, 2);
}
/** Web PinMapScreen confirm (d7bd1305, line 128; stories 1102, 1426): the pin the lookup read goes with the place. When that
 *  answer does not come, only a place-only yes stands; with no pin read, the place-only answer stands, whatever it is. */
export const serveAfterLookup = <S extends { serviceable: boolean }>(placeOnly: S | null, withPin: S | null, pinRead: boolean): S | null =>
  pinRead ? withPin ?? (placeOnly?.serviceable ? placeOnly : null) : placeOnly;
/** Web PinMapScreen confirm (lines 133 to 136): no answer asks again (story 1426); a no with a pin read offers the invite
 *  (board C6d), never in Edit; anything else goes on to the details. */
export const confirmStep = (serve: { serviceable: boolean } | null, o: { edit: boolean; canInvite: boolean; pinRead: boolean }): "again" | "invite" | "details" =>
  !serve ? "again" : !serve.serviceable && !o.edit && o.canInvite && o.pinRead ? "invite" : "details";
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

/** N-42 (web CR-0042, daf7a671): the pin code takes digits only, typed or pasted. */
export const pinDigits = (t: string): string => t.replace(/\D/g, "");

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

/** S28a, web App.tsx 1295 (d7bd130): the menu's place label is the chosen saved row's label, else "Serving at".
 *  ponytail: web says HERE when the place is the phone's own point; native has no such place yet (audit row 7). */
export const placeLabel = (saved: Pick<SavedAddress, "id" | "label">[], selectedId: string | null): string =>
  saved.find((r) => r.id === selectedId)?.label ?? "Serving at";
