// A4-S13: every rider's online on and off lines of one India day, oldest first (table state_changes, F1-S10 proposal).
// Null when the read fails or the table does not exist yet. by_user is never read.
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, changeLine, slotOf, type ChangeLine, type IsoTime, type IstDay } from "@goserve/brain";
import { getClient } from "../live";

type Row = { thing: "rider"; thing_id: string; field: string; old_value: never; new_value: never; at: IsoTime; by_role: string };

export async function readRiderOnlineLines(day: IstDay, c: Pick<SupabaseClient, "from"> = getClient()): Promise<ChangeLine[] | null> {
  try {
    const { data, error } = await c.from("state_changes").select("thing, thing_id, field, old_value, new_value, at, by_role")
      .eq("thing", "rider").eq("field", "online").gte("at", slotOf(`${day}T00`).from).lt("at", slotOf(`${addDays(day, 1)}T00`).from)
      .order("at", { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return (data as Row[])
      .map((r) => changeLine({ thing: r.thing, id: r.thing_id, field: r.field, old: r.old_value, new: r.new_value, at: r.at, role: r.by_role }))
      .filter((l): l is ChangeLine => l !== null);
  } catch {
    return null;
  }
}
