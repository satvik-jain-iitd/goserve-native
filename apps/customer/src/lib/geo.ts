// Real places for the address flow: the words under the pin and the place search, both from OpenStreetMap's Nominatim (no key).
// The words follow web origin/main:app/src/lib/locate.ts addressFrom (ac13c7ab).
// ponytail: the public Nominatim server allows about one call a second and is for light use. Web asks its own functions first
// (geocode, place-search: Ola Maps, then our pin table). Upgrade: call those two functions when the native app gets Supabase.
import type { Place, Recent } from "./addresses";

import { NOMINATIM as BASE, NOMINATIM_HEADERS as HEADERS } from "@goserve/shared-utils";
// The words of a point now live in shared-utils (the admin's kitchen pin asks them too).
export { addressFrom, reverseAddress } from "@goserve/shared-utils";
type Parts = Record<string, string>;

type Hit = { place_id?: number; name?: string; display_name?: string; lat?: string; lon?: string; address?: Parts };
/** Places in India for the typed words, nearest to `at` first when given. null: could not search; []: nothing matches. */
export async function searchPlaces(q: string, at?: Place, fetchFn: typeof fetch = fetch): Promise<Recent[] | null> {
  try {
    const box = at ? `&viewbox=${at.lng - 0.5},${at.lat + 0.5},${at.lng + 0.5},${at.lat - 0.5}` : "";
    const res = await fetchFn(`${BASE}/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(q)}${box}`, { headers: HEADERS });
    if (!res.ok) return null;
    const rows: Hit[] = await res.json();
    return rows.flatMap((r) => {
      const lat = Number(r.lat), lng = Number(r.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || !r.display_name) return [];
      const parts = r.display_name.split(",").map((s) => s.trim()).filter((s) => s && s !== "India");
      return [{ id: `place-${r.place_id ?? `${lat},${lng}`}`, name: r.name || parts[0], address: parts.slice(1).join(", "), pin: /^\d{6}$/.test(r.address?.postcode ?? "") ? r.address!.postcode : "", lat, lng }];
    });
  } catch { return null; }
}
