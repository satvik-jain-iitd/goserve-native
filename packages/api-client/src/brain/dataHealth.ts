// F3-S14: read last night's health summary (table data_health_runs, proposal F3-S15, not applied yet).
// Until the table exists the server says PGRST205 and the answer is null, as it is when the night did not run.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { HealthRun } from "@goserve/brain";
import { getClient } from "../live";

const HEALTH_RUN_COLS = "day, status, check_version, orders_checked, orders_clean, per_check, kitchens, error";
export type HealthRunRow = {
  day: string; status: string; check_version: string; orders_checked: number; orders_clean: number;
  per_check: Record<string, number> | null; kitchens: { kitchen_id: string; orders_checked: number; orders_clean: number }[] | null; error: string | null;
};

const share = (clean: number, checked: number) => (checked > 0 ? Math.round((clean / checked) * 1000) / 1000 : null);

/** snake_case to camelCase. A run that is not ok has no summary. Kitchens sorted by kitchenId. */
export function healthRunOf(r: HealthRunRow): HealthRun {
  if (r.status !== "ok") return { day: r.day, status: "failed", summary: null, error: r.error ?? null };
  const kitchens = (r.kitchens ?? [])
    .map((k) => ({ kitchenId: k.kitchen_id, ordersChecked: k.orders_checked, ordersClean: k.orders_clean, cleanShare: share(k.orders_clean, k.orders_checked) }))
    .sort((a, b) => (a.kitchenId < b.kitchenId ? -1 : a.kitchenId > b.kitchenId ? 1 : 0));
  return {
    day: r.day, status: "ok", error: r.error ?? null,
    summary: {
      day: r.day, checkVersion: r.check_version, ordersChecked: r.orders_checked, ordersClean: r.orders_clean,
      cleanShare: share(r.orders_clean, r.orders_checked), perCheck: { ...(r.per_check ?? {}) }, kitchens,
    },
  };
}

/** null when the table is missing, the read fails, or there is no run row for the day. */
export async function readHealthRun(day: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<HealthRun | null> {
  try {
    const { data, error } = await c.from("data_health_runs").select(HEALTH_RUN_COLS).eq("day", day);
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return healthRunOf(data[0] as unknown as HealthRunRow);
  } catch {
    return null;
  }
}
