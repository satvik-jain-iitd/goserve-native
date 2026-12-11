// F4-S19: the decision seats of one kitchen through get_decision_seats_v1 (docs/ai-plan/sql/F4/001; admins only).
// Null when the function is missing, the caller is not an admin, the answer has a bad shape, or any error.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SeatRow } from "@goserve/brain";
import { getClient } from "../live";

export async function readSeats(kitchenId: string, c?: Pick<SupabaseClient, "rpc">): Promise<SeatRow[] | null> {
  try {
    const { data, error } = await (c ?? getClient()).rpc("get_decision_seats_v1", { p_kitchen: kitchenId });
    const ans = data as { ok?: boolean; seats?: unknown } | null;
    return !error && ans?.ok === true && Array.isArray(ans.seats) ? (ans.seats as SeatRow[]) : null;
  } catch {
    return null;
  }
}
