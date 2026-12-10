// Epic 6 (6-S16): read the counts of one kitchen for a span of days (6-S05 proposal table dish_day_counts).
// Every save is a new row; the last one of each dish and day wins (wasteLatestLines). Null when the read fails or the table does not exist yet.
import type { SupabaseClient } from "@supabase/supabase-js";
import { WASTE_FATES, wasteLatestLines, type IstDay, type WasteFate, type WasteLine } from "@goserve/brain";
import { getClient } from "../live";

export const WASTE_COUNT_COLS = "kitchen_id, day, slot, dish_id, dish_name, cooked, left_over, went, saved_at";

type WasteCountRow = {
  kitchen_id: string; day: string; slot: string; dish_id: string; dish_name: string;
  cooked: number; left_over: number; went: string | null; saved_at: string;
};

/** A word the app does not know becomes null, never a fate. */
export function wasteLineOfRow(r: WasteCountRow): WasteLine {
  const went = WASTE_FATES.includes(r.went as WasteFate) ? (r.went as WasteFate) : null;
  return {
    kitchenId: r.kitchen_id, day: r.day, slot: r.slot, dishId: r.dish_id, dishName: r.dish_name,
    cooked: r.cooked, left: r.left_over, went, savedAt: r.saved_at,
  };
}

export async function readWasteCounts(
  kitchenId: string, from: IstDay, to: IstDay, c: Pick<SupabaseClient, "from"> = getClient(),
): Promise<WasteLine[] | null> {
  try {
    const { data, error } = await c.from("dish_day_counts").select(WASTE_COUNT_COLS)
      .eq("kitchen_id", kitchenId).gte("day", from).lte("day", to).order("saved_at", { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return wasteLatestLines((data as WasteCountRow[]).map(wasteLineOfRow));
  } catch {
    return null;
  }
}
