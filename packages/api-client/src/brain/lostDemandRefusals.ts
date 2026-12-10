// A1-S19: the day's refusal codes of the quote and orders functions, from run_log (admin read, web 0013_city_model.sql:110).
// Web withRunLog writes workflow 'fn:<name>' and the error code (supabase/functions/_shared/runlog.ts, d7bd1305).
// Codes are not sorted into kinds here; lostDemandCoverage (A1-S09) does that. Null when the read fails.
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, type IsoTime, type IstDay } from "@goserve/brain";
import { getClient } from "../live";

type Row = { error: unknown; created_at: IsoTime };

export async function readRefusalCodes(day: IstDay, c: Pick<SupabaseClient, "from"> = getClient()): Promise<{ code: string; at: IsoTime }[] | null> {
  try {
    const { data, error } = await c.from("run_log").select("error, created_at")
      .in("workflow", ["fn:quote", "fn:orders"]).not("error", "is", null)
      .gte("created_at", `${day}T00:00:00+05:30`).lt("created_at", `${addDays(day, 1)}T00:00:00+05:30`);
    if (error || !Array.isArray(data)) return null;
    return (data as Row[]).filter((r) => typeof r.error === "string" && r.error !== "").map((r) => ({ code: r.error as string, at: r.created_at }));
  } catch {
    return null;
  }
}
