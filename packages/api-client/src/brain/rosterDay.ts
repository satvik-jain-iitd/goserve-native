// A4-S19: read and work out one day's roster view: the roster by hour, the rider ledger, a verdict per roster hour and the
// day's number. W18: the orders forecast (W1's rule) fills each hour; no forecast gives the floor. A failed kitchens read is null; a failed
// lines or trips read keeps the roster and leaves the ledger, verdicts and day's number null. Never throws.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  FORECAST_PARAMS, forecastDemandOf, forecastMedian, forecastOrderCounts, rosterOrdersBySlot, slotKeyOf, slotsOfDay, type SlotForecast,
  addDays, riderLedgerDayNumber, riderLedgerOf, riderSessionsOf, rosterDayOf, ROSTER_PARAMS, scoreRosterSlot, slotOf, tripMinutesOf,
  type IsoTime, type IstDay, type RiderLedger, type RosterKitchen, type RosterRow, type SlotKey,
} from "@goserve/brain";
import { getClient } from "../live";
import { readDayTrips } from "./dayTrips";
import { readForecastOrders } from "./forecastOrders";
import { readRiderOnlineLines } from "./riderOnlineLines";

export type RosterDayView = { day: IstDay; roster: RosterRow[]; ledger: RiderLedger | null; verdicts: Record<SlotKey, string> | null; dayNumber: number | null; notes: string[] };

type KitchenRow = { id: string; active: boolean; opens_at: string | null; closes_at: string | null };

/** W18: expected orders per hour of `day`, summed over the active kitchens (forecastMedian of the last four same weekdays, as W1).
 *  Any kitchen's read failing gives {}: a half sum would under-staff without telling anyone, and {} falls back to the floor. */
// ponytail: an open hour is one that had any order of that kitchen (as W3b), so a quiet open hour is missing, not 0.
async function rosterOrders(kitchens: RosterKitchen[], day: IstDay, c: Pick<SupabaseClient, "from">): Promise<Record<SlotKey, number | null>> {
  const since = slotOf(`${addDays(day, -FORECAST_PARAMS.weeksBack * 7)}T00`).from, now = slotOf(`${day}T00`).from;
  const forecasts: SlotForecast[] = [];
  for (const k of kitchens.filter((x) => x.active)) {
    const rows = await readForecastOrders(k.id, since, c);
    if (!rows) return {};
    const open = [...new Set(rows.map((r) => slotKeyOf(r.placedAt)))];
    const past = forecastOrderCounts(rows, k.id, open).counts.map((n) => forecastDemandOf(n, null));
    for (const { key } of slotsOfDay(day)) {
      const chose = forecastMedian({ now, kitchenId: k.id, slot: key, of: "orders", past }, FORECAST_PARAMS).chose;
      if ("mid" in chose) forecasts.push({ kitchenId: k.id, slot: key, of: "orders", mid: chose.mid, lo: chose.lo, hi: chose.hi, days: chose.days });
    }
  }
  return forecasts.length ? rosterOrdersBySlot(forecasts, day) : {};
}

export async function readRosterDay(day: IstDay, now: IsoTime, c: Pick<SupabaseClient, "from"> = getClient()): Promise<RosterDayView | null> {
  try {
    const k = await c.from("kitchens").select("id, active, opens_at, closes_at");
    if (k.error || !Array.isArray(k.data)) return null;
    const kitchens: RosterKitchen[] = (k.data as KitchenRow[]).map((r) => ({ id: r.id, active: r.active, opensAt: r.opens_at, closesAt: r.closes_at }));
    const [lines, trips, ordersBySlot] = await Promise.all([readRiderOnlineLines(day, c), readDayTrips(day, c), rosterOrders(kitchens, day, c)]);
    const tripMin = trips ? tripMinutesOf(trips, ROSTER_PARAMS).tripMin : ROSTER_PARAMS.tripMin;
    const roster = rosterDayOf({ now, day, kitchens, ordersBySlot, tripMin }, ROSTER_PARAMS);
    if (!lines || !trips) return { day, roster, ledger: null, verdicts: null, dayNumber: null, notes: ["rider lines or trips could not be read"] };
    const from = slotOf(`${day}T00`).from, end = slotOf(`${addDays(day, 1)}T00`).from;
    const until = Date.parse(now) < Date.parse(end) ? now : end;
    const ledger = riderLedgerOf(day, riderSessionsOf(lines, { from, until }).sessions, trips);
    const verdicts: Record<SlotKey, string> = {};
    for (const r of roster) {
      const row = ledger.rows.find((l) => l.slot === r.seen.slot);
      // W19: the verdict is hindsight (the orders that really came), so it shows only once the hour has ended.
      if (row && Date.parse(slotOf(r.seen.slot).to) <= Date.parse(now)) verdicts[r.seen.slot] = scoreRosterSlot(row, ROSTER_PARAMS).verdict;
    }
    const n = riderLedgerDayNumber(ledger);
    return { day, roster, ledger, verdicts, dayNumber: n.value, notes: n.notes };
  } catch {
    return null;
  }
}
