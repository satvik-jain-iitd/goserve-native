// W1 (1-S20): one kitchen's orders since a time, for tomorrow's per-hour guess (brain forecastOrderCounts, 1-S02).
// Only three plain columns: no name, phone, address or bill. RLS orders_my_kitchen lets the staff read their own kitchen.
// A failed read is null (as readPromiseScore).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ForecastOrderIn, IsoTime } from "@goserve/brain";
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
