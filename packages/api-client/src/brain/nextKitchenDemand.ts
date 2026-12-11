// 9-S17: the per-pin counts of next_kitchen_demand_v1 (docs/ai-plan/sql/9/001, 9-S14; admins only).
// Null when the function is missing, the caller is not an admin, or any error. A bad row is left out. Counts only, no person.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { IstDay, NextKitchenPinDay } from "@goserve/brain";
import { getClient } from "../live";

type Row = { pin: unknown; day: unknown; looked_not_asked: unknown; askers: unknown };
const count = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

export async function readNextKitchenDemand(from: IstDay, to: IstDay, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<NextKitchenPinDay[] | null> {
  try {
    const { data, error } = await c.rpc("next_kitchen_demand_v1", { p_from: from, p_to: to });
    if (error || !Array.isArray(data)) return null;
    return (data as Row[])
      .filter((r) => typeof r.pin === "string" && /^[0-9]{6}$/.test(r.pin) && typeof r.day === "string" && count(r.looked_not_asked) && count(r.askers))
      .map((r) => ({ pin: r.pin as string, day: r.day as string, lookedNotAsked: r.looked_not_asked as number, askers: r.askers as number }));
  } catch {
    return null;
  }
}
