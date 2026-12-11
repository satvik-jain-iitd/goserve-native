// 1-S10: the special days of one city between two days (both kept), for the forecast to leave out.
// Table: docs/ai-plan/sql/1/001_special_days.sql. No table yet is an empty list with a flag, so the forecast still runs.
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, type ForecastSpecialDay, type IstDay } from "@goserve/brain";
import { getClient } from "../live";

export async function readForecastSpecialDays(city: string, from: IstDay, to: IstDay, c: Pick<SupabaseClient, "from"> = getClient()): Promise<{ days: ForecastSpecialDay[]; tableMissing: boolean } | null> {
  try {
    const r = await c.from("special_days").select("day, city, kind, name, source").eq("city", city).gte("day", from).lt("day", addDays(to, 1)).order("day", { ascending: true });
    if ((r.error as { code?: string } | null)?.code === "PGRST205") return { days: [], tableMissing: true };
    if (r.error || !Array.isArray(r.data)) return null;
    return { days: (r.data as unknown as ForecastSpecialDay[]).map(({ day, city, kind, name, source }) => ({ day, city, kind, name, source })), tableMissing: false };
  } catch {
    return null;
  }
}
