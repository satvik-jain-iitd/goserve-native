// F1-S12: read the change lines of one kitchen, dish or rider in a window (table state_changes, F1-S10 proposal).
// Null when the read fails or the table does not exist yet (the live.ts kitchenNamesOf way). by_user is never read.
import type { SupabaseClient } from "@supabase/supabase-js";
import { changeLine, type ChangeLine, type ChangeThing, type IsoTime } from "@goserve/brain";
import { getClient } from "../live";

type Row = { thing: ChangeThing; thing_id: string; field: string; old_value: never; new_value: never; at: IsoTime; by_role: string };

export async function readStateChanges(q: { thing: ChangeThing; thingId: string; from: IsoTime; to: IsoTime }, c: Pick<SupabaseClient, "from"> = getClient()): Promise<ChangeLine[] | null> {
  try {
    const { data, error } = await c.from("state_changes").select("thing, thing_id, field, old_value, new_value, at, by_role")
      .eq("thing", q.thing).eq("thing_id", q.thingId).gte("at", q.from).lt("at", q.to).order("at", { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return (data as Row[])
      .map((r) => changeLine({ thing: r.thing, id: r.thing_id, field: r.field, old: r.old_value, new: r.new_value, at: r.at, role: r.by_role }))
      .filter((l): l is ChangeLine => l !== null);
  } catch {
    return null;
  }
}
