// Epic 6 (6-S17): save one count as one new dish_day_counts row (6-S05 proposal). Insert only: a fix is one more row, never a change.
// A count that cannot be true is never sent. Null when the save fails or the table does not exist yet. by_user and saved_at are filled by the server.
import type { SupabaseClient } from "@supabase/supabase-js";
import { wasteLineProblem, type WasteLine } from "@goserve/brain";
import { getClient } from "../live";

export async function saveWasteCount(
  line: WasteLine, carriedIn: number, c: Pick<SupabaseClient, "from"> = getClient(),
): Promise<true | { error: string } | null> {
  const problem = wasteLineProblem(line, carriedIn);
  if (problem) return { error: problem };
  try {
    const { error } = await c.from("dish_day_counts").insert({
      kitchen_id: line.kitchenId, day: line.day, slot: line.slot, dish_id: line.dishId, dish_name: line.dishName,
      cooked: line.cooked, left_over: line.left, went: line.went,
    });
    return error ? null : true;
  } catch {
    return null;
  }
}
