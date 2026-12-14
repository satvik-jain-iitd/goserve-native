// W1 (1-S20): one kitchen's orders since a time, for tomorrow's per-hour guess (brain forecastOrderCounts, 1-S02).
// Only three plain columns: no name, phone, address or bill. RLS orders_my_kitchen lets the staff read their own kitchen.
// A failed read is null (as readPromiseScore).
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  FORECAST_PARAMS, addDays, forecastDemandOf, forecastMedian, slotKeyOf, slotOf, slotsOfDay,
  type ForecastOf, type ForecastOrderIn, type IsoTime, type IstDay, type SlotForecast, type SlotKey,
} from "@goserve/brain";
import { getClient } from "../live";

export const FORECAST_ORDER_COLS = "id, kitchen_id, created_at";
// PostgREST answers at most 1000 rows by default. A full page may be a cut answer, and a cut answer would undercount
// tomorrow without telling anyone, so it is no answer: no forecast beats a wrong one (QA).
// ponytail: one page only; page with .range() when a pilot kitchen passes about 35 orders a day.
export const FORECAST_ORDER_CAP = 1000;

type Row = { id: string; kitchen_id: string; created_at: IsoTime };

// ponytail: synthetic is a kitchens column (notebookOrders.ts), not an order one, and the staff read their own kitchen only,
// so every row is false. Reading kitchens.synthetic here would blank the test kitchen's dry run (pilot plan step 1).
export async function readForecastOrders(kitchenId: string, since: IsoTime, c: Pick<SupabaseClient, "from"> = getClient()): Promise<ForecastOrderIn[] | null> {
  try {
    const { data, error } = await c.from("orders").select(FORECAST_ORDER_COLS).eq("kitchen_id", kitchenId).gte("created_at", since);
    if (error || !Array.isArray(data) || data.length >= FORECAST_ORDER_CAP) return null;
    return (data as Row[]).map((r) => ({ orderId: r.id, kitchenId: r.kitchen_id, placedAt: r.created_at, synthetic: false }));
  } catch {
    return null;
  }
}

// W3b (5-S27): today's plates per dish per hour, for the cook plan (todayCookPlan readForecast). Same read and cap as above,
// plus items: only menu_item_id and qty are used. No name, phone, address or bill.
export const DISH_FORECAST_COLS = "id, kitchen_id, created_at, items";
type DishRow = Row & { items: unknown };

const platesOf = (items: unknown): [string, number][] =>
  Array.isArray(items)
    ? items.flatMap((i) => (i && typeof i.menu_item_id === "string" && Number.isFinite(i.qty) && i.qty > 0 ? [[i.menu_item_id, i.qty] as [string, number]] : []))
    : [];

/** The median of the last four same weekdays (forecastMedian, as W1) per dish and hour of day. No rows, no guess or no answer: null. */
// ponytail: an open hour is one that had any order of this kitchen (as W1 without kitchen hours), so a quiet open hour is missing, not 0.
export async function readDishForecast(kitchenId: string, day: IstDay, c: Pick<SupabaseClient, "from"> = getClient()): Promise<SlotForecast[] | null> {
  try {
    const since = slotOf(`${addDays(day, -FORECAST_PARAMS.weeksBack * 7)}T00`).from;
    const { data, error } = await c.from("orders").select(DISH_FORECAST_COLS).eq("kitchen_id", kitchenId).gte("created_at", since);
    if (error || !Array.isArray(data) || !data.length || data.length >= FORECAST_ORDER_CAP) return null;
    const open = new Set<SlotKey>(), plates = new Map<string, Map<SlotKey, number>>();
    for (const r of data as DishRow[]) {
      if (r.kitchen_id !== kitchenId) continue;
      const slot = slotKeyOf(r.created_at);
      open.add(slot);
      for (const [dish, qty] of platesOf(r.items)) {
        const m = plates.get(dish) ?? plates.set(dish, new Map()).get(dish)!;
        m.set(slot, (m.get(slot) ?? 0) + qty);
      }
    }
    const now = slotOf(`${day}T00`).from, out: SlotForecast[] = [];
    for (const [dish, m] of plates) {
      const of: ForecastOf = `dish:${dish}`;
      const past = [...open].map((slot) => forecastDemandOf({ kitchenId, slot, of, count: m.get(slot) ?? 0 }, null));
      for (const { key } of slotsOfDay(day)) {
        const chose = forecastMedian({ now, kitchenId, slot: key, of, past }, FORECAST_PARAMS).chose;
        if ("mid" in chose && Math.floor(chose.hi + 0.5) > 0) out.push({ kitchenId, slot: key, of, mid: chose.mid, lo: chose.lo, hi: chose.hi, days: chose.days });
      }
    }
    return out.length ? out : null;
  } catch {
    return null;
  }
}
