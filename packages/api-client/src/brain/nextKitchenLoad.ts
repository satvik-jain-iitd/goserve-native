// 9-S25: everything the next-kitchen picker (9-S22 nextKitchenPick) needs, in one read.
// Counts for the look-back days, the centres of the counted pins, the kitchens and the candidate places.
// Null when any one read gives null or throws. The reads are injected so the test needs no server.
import { istDayOf, type IsoTime, type NextKitchenKitchen, type NextKitchenParams, type NextKitchenPickIn } from "@goserve/brain";
import { fetchKitchens, type AreaKitchen } from "../live";
import { readNextKitchenDemand } from "./nextKitchenDemand";
import { readPinCentres } from "./nextKitchenPinCentres";
import { readCandidatePlaces } from "./candidatePlaces";

type Read = { demand: typeof readNextKitchenDemand; centres: typeof readPinCentres; kitchens: () => Promise<AreaKitchen[]>; places: typeof readCandidatePlaces };
const REAL: Read = { demand: readNextKitchenDemand, centres: readPinCentres, kitchens: () => fetchKitchens(), places: readCandidatePlaces };

const kitchenOf = (k: AreaKitchen): NextKitchenKitchen => ({ id: k.id, pinCodes: k.pin_codes, lat: k.lat, lng: k.lng, radiusM: k.radius_m ?? null });

export async function loadNextKitchen(now: IsoTime, p: NextKitchenParams, read: Read = REAL): Promise<NextKitchenPickIn | null> {
  try {
    const pinDays = await read.demand(istDayOf(new Date(Date.parse(now) - p.lookBackDays * 86_400_000).toISOString()), istDayOf(now));
    if (!pinDays) return null;
    const centres = await read.centres([...new Set(pinDays.map((d) => d.pin))], p.pilotBox);
    const kitchens = await read.kitchens();
    const places = await read.places();
    if (!centres || !kitchens || !places) return null;
    return { now, pinDays, centres, kitchens: kitchens.map(kitchenOf), places };
  } catch {
    return null;
  }
}
