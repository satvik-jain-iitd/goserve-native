// The one delivery place this phone keeps (FND-0177), port of web origin/main:app/src/lib/place.ts (d7bd1305, story 1532):
// the point, the words, the pin code, the house, the landmark and a confirmed mark, in the app's saved values under web's key.
// confirmed: the customer set this point (a saved address with its point, or "Confirm & proceed" on the pin map). A raw
// phone fix has a point and is not confirmed. id: the saved address row this place is, or null.
// ponytail: web also keeps the pin code under gs-pin and forgets gs-kitchen with the place (area.ts savePin, forgetArea),
// for its remembered kitchen. Native keeps no kitchen per pin code yet; add both with that cache.
import { appStore, type InkStore } from "@goserve/ui-components";
import { isPin } from "./addresses";

export type StoredPlace = { address: string; pin: string; lat: number | null; lng: number | null; house: string; landmark: string; confirmed: boolean; id: string | null };

const KEY = "gs-place";
const text = (v: unknown) => (typeof v === "string" ? v : "");

export function loadPlace(store: InkStore = appStore()): StoredPlace | null {
  try {
    const raw = JSON.parse(store.getItem(KEY) ?? "null");
    if (raw && typeof raw === "object" && isPin(text(raw.pin))) {
      const has = Number.isFinite(raw.lat) && Number.isFinite(raw.lng);
      return { address: text(raw.address), pin: raw.pin, lat: has ? raw.lat : null, lng: has ? raw.lng : null, house: text(raw.house), landmark: text(raw.landmark), confirmed: has && raw.confirmed === true, id: text(raw.id) || null };
    }
  } catch { /* damaged: no place */ }
  return null;
}

export function savePlace(p: StoredPlace, store: InkStore = appStore()): void {
  try { store.setItem(KEY, JSON.stringify(p)); } catch { /* not kept: asked again next time */ }
}

export function clearPlace(store: InkStore = appStore()): void {
  try { store.removeItem(KEY); } catch { /* nothing to forget */ }
}

/** The point an order may carry: only a confirmed one. */
export const pointOf = (p: StoredPlace | null): { lat: number; lng: number } | null =>
  p && p.confirmed && p.lat !== null && p.lng !== null ? { lat: p.lat, lng: p.lng } : null;
