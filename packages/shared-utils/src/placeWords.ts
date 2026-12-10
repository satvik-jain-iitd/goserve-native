// The words of a point on the map, from OpenStreetMap's Nominatim (no key): used by the customer's pin map and the admin's
// kitchen pin. The words follow web lib/locate.ts addressFrom.
// ponytail: the public Nominatim server allows about one call a second and is for light use. Web asks its own geocode
// function first (Ola Maps, then OpenStreetMap; FND-0158). Upgrade: call that function when the native app gets Supabase.
export type PlaceWords = { address: string; pin: string | null };
type Parts = Record<string, string>;
export const NOMINATIM = "https://nominatim.openstreetmap.org";
export const NOMINATIM_HEADERS = { "User-Agent": "GoServe-native/1.0", "Accept-Language": "en" };

/** "Boring Road, Patna, Bihar": the street parts, the city and the state. Never the country. */
export function addressFrom(a: Parts | undefined): PlaceWords | null {
  if (!a) return null;
  const street = [a.house_number, a.road, a.neighbourhood ?? a.suburb, a.city ?? a.town ?? a.village ?? a.state_district].filter(Boolean);
  if (street.length === 0) return null;
  if (a.state && street[street.length - 1] !== a.state) street.push(a.state);
  return { address: street.join(", "), pin: /^\d{6}$/.test(a.postcode ?? "") ? a.postcode : null };
}

/** The words of a point. null: could not read them (no network, no answer). */
export async function reverseAddress(p: { lat: number; lng: number }, fetchFn: typeof fetch = fetch): Promise<PlaceWords | null> {
  try {
    const res = await fetchFn(`${NOMINATIM}/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${p.lat}&lon=${p.lng}`, { headers: NOMINATIM_HEADERS });
    return res.ok ? addressFrom((await res.json()).address) : null;
  } catch { return null; }
}
