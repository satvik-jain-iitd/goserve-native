// The map's words and search through web's own functions on the test server. Port of web at 62d2cf4: lib/locate.ts
// findAddress (story 998: Ola Maps through our geocode function, the phone never holds a key; any no and OpenStreetMap
// answers as before) and lib/placeSearch.ts (story 1036/1519: places near the map, Ola first, our pin table the backup).
// And of web at d7bd1305: lib/pinMap.ts serveAt (story 1102: the server says if a kitchen serves the place on the map).
import { reverseAddress } from "@goserve/shared-utils";
import { getClient, server, serverFetch } from "./live";

export type Looked = { address: string; pin: string | null; from: "ola" | "osm" };
const bearer = async () => (await getClient().auth.getSession()).data.session?.access_token ?? server().key;

/** The words and the pin of a point: Ola Maps first, then OpenStreetMap. Ola's answer is never stored by place (Ola's terms). */
export async function findAddress(p: { lat: number; lng: number }, fetchFn: typeof fetch = serverFetch): Promise<Looked | null> {
  try {
    const { url, key } = server();
    const res = await fetchFn(`${url}/functions/v1/geocode?lat=${p.lat}&lng=${p.lng}`, { headers: { apikey: key, authorization: `Bearer ${await bearer()}` } });
    if (res.ok) {
      const a = await res.json();
      if (a?.ok && typeof a.address === "string" && a.address.trim()) return { address: a.address, pin: /^\d{6}$/.test(a.pin ?? "") ? a.pin : "", from: "ola" };
    }
  } catch { /* off, over the cap, no connection: OpenStreetMap answers */ }
  const osm = await reverseAddress(p);
  return osm ? { ...osm, from: "osm" } : null;
}

export type Serve = { serviceable: boolean; kitchenM: number | null };
/** One call to the serviceability function: can a kitchen reach this place, and how far is the nearest one. null = could
 *  not ask. The pin the map read goes with the place. */
export async function serveAt(p: { lat: number; lng: number }, pin?: string | null, fetchFn: typeof fetch = serverFetch): Promise<Serve | null> {
  try {
    const { url, key } = server();
    const res = await fetchFn(`${url}/functions/v1/serviceability?lat=${p.lat}&lng=${p.lng}${pin ? `&pin=${encodeURIComponent(pin)}` : ""}`, { headers: { apikey: key, authorization: `Bearer ${await bearer()}` } });
    if (!res.ok) return null;
    const body = await res.json();
    if (body?.ok !== true || typeof body.serviceable !== "boolean" || !Array.isArray(body.kitchens)) return null;
    const first = body.kitchens[0];
    return { serviceable: body.serviceable, kitchenM: body.serviceable && typeof first?.distance_m === "number" ? first.distance_m : null };
  } catch {
    return null;
  }
}

export type PlaceHit = { name: string; address: string; lat: number; lng: number; pin: string; served: boolean; from?: "ola" | "own" };
const isHit = (r: unknown): r is PlaceHit => {
  const h = r as PlaceHit;
  return !!h && typeof h.name === "string" && typeof h.address === "string" && typeof h.lat === "number" && typeof h.lng === "number" && typeof h.pin === "string" && typeof h.served === "boolean";
};
/** null = could not search; [] = nothing matches. `at` is where the map is, so the server asks near it. */
export async function placeSearch(q: string, at?: { lat: number; lng: number }, fetchFn: typeof fetch = serverFetch): Promise<PlaceHit[] | null> {
  try {
    const { url, key } = server();
    const res = await fetchFn(`${url}/functions/v1/place-search?q=${encodeURIComponent(q)}${at ? `&lat=${at.lat}&lng=${at.lng}` : ""}`, { headers: { apikey: key, authorization: `Bearer ${await bearer()}` } });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.ok === true && Array.isArray(body.results) ? body.results.filter(isHit).slice(0, 5) : null;
  } catch {
    return null;
  }
}
