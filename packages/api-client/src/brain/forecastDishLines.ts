// 1-S04: kitchen, time, dish and quantity of each item in a time window, with no person in them. Only three columns
// are asked; item.name and price are not read. Web: 0001_schema.sql:19-32 (orders.items), place_order_v2.sql:55.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { IsoTime } from "@goserve/brain";
import { getClient } from "../live";

export const FORECAST_DISH_COLS = "kitchen_id, created_at, items";
// Same shape as ForecastDishLine of packages/brain/src/forecastDishCounts.ts; import that name once brain's index exports it.
type DishLine = { kitchenId: string; placedAt: IsoTime; dishId: string; qty: number };
type Row = { kitchen_id: string; created_at: IsoTime; items: { menu_item_id?: string; qty?: number }[] | null };

export async function readForecastDishLines(from: IsoTime, to: IsoTime, c: Pick<SupabaseClient, "from"> = getClient()): Promise<DishLine[] | null> {
  try {
    const o = await c.from("orders").select(FORECAST_DISH_COLS).gte("created_at", from).lt("created_at", to).order("created_at", { ascending: true });
    if (o.error || !Array.isArray(o.data)) return null;
    return (o.data as unknown as Row[]).flatMap((r) =>
      (r.items ?? []).map((i) => ({ kitchenId: r.kitchen_id, placedAt: r.created_at, dishId: String(i?.menu_item_id), qty: Number(i?.qty) })),
    );
  } catch {
    return null;
  }
}
