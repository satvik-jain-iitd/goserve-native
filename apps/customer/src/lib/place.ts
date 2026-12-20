// The one delivery place this phone keeps (FND-0177), port of web origin/main:app/src/lib/place.ts (d7bd1305, story 1532):
// the point, the words, the pin code, the house, the landmark and a confirmed mark, in the app's saved values under web's key.
// confirmed: the customer set this point (a saved address with its point, or "Confirm & proceed" on the pin map). A raw
// phone fix has a point and is not confirmed. id: the saved address row this place is, or null.
// ponytail: web also keeps the pin code under gs-pin and forgets gs-kitchen with the place (area.ts savePin, forgetArea),
// for its remembered kitchen. Native keeps no kitchen per pin code yet; add both with that cache.
import type { DeliveryAddress } from "@goserve/domain-models";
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

/** The place App holds (its pin, the cart's address, the saved row), as the phone keeps it: web App.tsx 98, setPlace keeps
 *  the place on every change. Confirmed only with a real point: 0,0 is the "no point" of an order read without one
 *  (api-client liveOrders.ts). */
export const storedOf = (pin: string, a: Pick<DeliveryAddress, "houseNumber" | "streetName" | "landmark" | "location">, id: string | null): StoredPlace => {
  const at = a.location;
  const has = !!at && Number.isFinite(at.latitude) && Number.isFinite(at.longitude) && (at.latitude !== 0 || at.longitude !== 0);
  return { address: a.streetName, pin, lat: has ? at.latitude : null, lng: has ? at.longitude : null, house: a.houseNumber, landmark: a.landmark ?? "", confirmed: has, id };
};

/** storedOf turned round (S15c): the kept place back into the cart's address, on top of base. A place with no point gets
 *  0,0, the no-point the app uses. ponytail: a point that is not confirmed (web herePlace) would come back confirmed;
 *  native keeps none yet. */
export const addressOf = (p: StoredPlace, base: DeliveryAddress): DeliveryAddress => ({
  ...base, houseNumber: p.house, streetName: p.address, landmark: p.landmark, pincode: p.pin,
  location: p.lat !== null && p.lng !== null ? { latitude: p.lat, longitude: p.lng } : { latitude: 0, longitude: 0 },
});

/** The first step and pin (S15c-2): a kept place means the setup was done on this phone, so the menu opens on its pin;
 *  with none, the step is as given and there is no pin. */
export const startOf = <S extends string>(kept: StoredPlace | null, step: S): { step: S | "done"; pin: string | null } =>
  kept ? { step: "done", pin: kept.pin } : { step, pin: null };

/** N-39 (web CR-0037, daf7a671 App.tsx onBack): Back from the search closes a map that the location step's search opened, so
 *  the customer is back on that step; any other map shows again. */
export const backFromSearch = <T extends { fromAsk?: boolean }>(map: T | null): T | null => (map?.fromAsk ? null : map);
