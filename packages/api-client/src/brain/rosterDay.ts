// A4-S19: read and work out one day's roster view: the roster by hour, the rider ledger, a verdict per roster hour and the
// day's number. No forecast yet (epic 1), so every open hour gets the floor. A failed kitchens read is null; a failed
// lines or trips read keeps the roster and leaves the ledger, verdicts and day's number null. Never throws.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addDays, riderLedgerDayNumber, riderLedgerOf, riderSessionsOf, rosterDayOf, ROSTER_PARAMS, scoreRosterSlot, slotOf, tripMinutesOf,
  type IsoTime, type IstDay, type RiderLedger, type RosterKitchen, type RosterRow, type SlotKey,
} from "@goserve/brain";
import { getClient } from "../live";
import { readDayTrips } from "./dayTrips";
import { readRiderOnlineLines } from "./riderOnlineLines";

export type RosterDayView = { day: IstDay; roster: RosterRow[]; ledger: RiderLedger | null; verdicts: Record<SlotKey, string> | null; dayNumber: number | null; notes: string[] };

type KitchenRow = { id: string; active: boolean; opens_at: string | null; closes_at: string | null };

export async function readRosterDay(day: IstDay, now: IsoTime, c: Pick<SupabaseClient, "from"> = getClient()): Promise<RosterDayView | null> {
  try {
    const k = await c.from("kitchens").select("id, active, opens_at, closes_at");
    if (k.error || !Array.isArray(k.data)) return null;
    const kitchens: RosterKitchen[] = (k.data as KitchenRow[]).map((r) => ({ id: r.id, active: r.active, opensAt: r.opens_at, closesAt: r.closes_at }));
    const [lines, trips] = await Promise.all([readRiderOnlineLines(day, c), readDayTrips(day, c)]);
    const tripMin = trips ? tripMinutesOf(trips, ROSTER_PARAMS).tripMin : ROSTER_PARAMS.tripMin;
    const roster = rosterDayOf({ now, day, kitchens, ordersBySlot: {}, tripMin }, ROSTER_PARAMS);
    if (!lines || !trips) return { day, roster, ledger: null, verdicts: null, dayNumber: null, notes: ["rider lines or trips could not be read"] };
    const from = slotOf(`${day}T00`).from, end = slotOf(`${addDays(day, 1)}T00`).from;
    const until = Date.parse(now) < Date.parse(end) ? now : end;
    const ledger = riderLedgerOf(day, riderSessionsOf(lines, { from, until }).sessions, trips);
    const verdicts: Record<SlotKey, string> = {};
    for (const r of roster) {
      const row = ledger.rows.find((l) => l.slot === r.seen.slot);
      if (row) verdicts[r.seen.slot] = scoreRosterSlot(row, ROSTER_PARAMS).verdict;
    }
    const n = riderLedgerDayNumber(ledger);
    return { day, roster, ledger, verdicts, dayNumber: n.value, notes: n.notes };
  } catch {
    return null;
  }
}
