// Epic 6 (6-S29): one read gives the day's ledger of a kitchen: its hours, counts, orders and dish costs, summed by wasteDayOf.
// No counts table or a failed order read gives null. No cost table still gives the ledger, with every row "cost not set".
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, wasteDayOf, WASTE_PARAMS, type IstDay, type KitchenHours, type WasteDay } from "@goserve/brain";
import { getClient } from "../live";
import { readDishCosts } from "./dishCosts";
import { readWasteCounts } from "./wasteCounts";
import { readWasteOrders } from "./wasteOrders";

export async function readWasteDay(kitchenId: string, day: IstDay, c: Pick<SupabaseClient, "from"> = getClient()): Promise<WasteDay | null> {
  try {
    const k = await c.from("kitchens").select("opens_at, closes_at").eq("id", kitchenId).maybeSingle();
    const row = k.error ? null : (k.data as { opens_at: string | null; closes_at: string | null } | null);
    const hours: KitchenHours | null = row ? { opensAt: row.opens_at, closesAt: row.closes_at } : null;
    const lines = await readWasteCounts(kitchenId, addDays(day, -WASTE_PARAMS.keptCarryDays), day, c);
    if (!lines) return null;
    // The next day too: a kitchen open past midnight puts those orders in this kitchen day.
    const orders = await readWasteOrders(kitchenId, `${day}T00:00:00+05:30`, `${addDays(day, 2)}T00:00:00+05:30`, c);
    if (!orders) return null;
    const costs = (await readDishCosts(c)) ?? [];
    return wasteDayOf({ kitchenId, day, hours, lines, orders, costs }, WASTE_PARAMS);
  } catch {
    return null;
  }
}
