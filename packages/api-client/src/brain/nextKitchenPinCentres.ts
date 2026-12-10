// 9-S16: the centre point of each pin, from the server's own pin list (web 20261108140000_nearest_pin.sql:4-13,
// table pincodes: pin, lat, lng; GeoNames CC BY 4.0). Null on any error; a pin not in the list is left out, never guessed.
// Pin centres are public places, not a person's place.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

// ponytail: same shapes as NextKitchenParams["pilotBox"] and NextKitchenPoint (brain 9-S01, 9-S05); written here
// until the brain index exports them, then import them from @goserve/brain.
type PinBox = Readonly<{ south: number; north: number; west: number; east: number }>;
type PinPoint = { lat: number; lng: number };
type Row = { pin: string; lat: number | null; lng: number | null };

export async function readPinCentres(pins: readonly string[], box: PinBox, c: Pick<SupabaseClient, "from"> = getClient()): Promise<Record<string, PinPoint> | null> {
  if (pins.length === 0) return {};
  try {
    const { data, error } = await c.from("pincodes").select("pin, lat, lng").in("pin", [...pins]);
    if (error || !Array.isArray(data)) return null;
    const out: Record<string, PinPoint> = {};
    for (const r of data as Row[]) {
      if (typeof r.lat !== "number" || typeof r.lng !== "number") continue;
      if (r.lat < box.south || r.lat > box.north || r.lng < box.west || r.lng > box.east) continue;
      out[r.pin] = { lat: r.lat, lng: r.lng };
    }
    return out;
  } catch {
    return null;
  }
}
