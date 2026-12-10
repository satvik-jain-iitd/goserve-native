// F3-S25: check one day when the page is opened, before any night run exists (architecture.md section 7).
// It reads only ids, kitchens and event times: no actor, reason or by_user column, and never rider_pings,
// so pings stay null and no ping rule fires until F6 allows the join (F3-S17).
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addDays, healthCheckOrder, healthOrdersOf, healthSummary, HEALTH_PARAMS,
  type HealthEventRow, type HealthFinding, type HealthSummary,
} from "@goserve/brain";
import { getClient } from "../live";

const HEALTH_END_EVENTS = ["order.delivered", "order.cancelled"];

/** null when any read fails. */
export async function checkHealthDayLive(day: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<{ summary: HealthSummary; findings: HealthFinding[] } | null> {
  try {
    const [ends, kitchens] = await Promise.all([
      c.from("order_events").select("order_id").in("event", HEALTH_END_EVENTS)
        .gte("created_at", `${day}T00:00:00+05:30`).lt("created_at", `${addDays(day, 1)}T00:00:00+05:30`),
      c.from("kitchens").select("id").eq("synthetic", true),
    ]);
    if (ends.error || kitchens.error || !Array.isArray(ends.data) || !Array.isArray(kitchens.data)) return null;
    const ids = [...new Set((ends.data as { order_id: string }[]).map((r) => r.order_id))];
    let rows: HealthEventRow[] = [];
    if (ids.length > 0) {
      const steps = await c.from("order_events").select("order_id, kitchen_id, event, created_at").in("order_id", ids);
      if (steps.error || !Array.isArray(steps.data)) return null;
      rows = steps.data as unknown as HealthEventRow[];
    }
    const orders = healthOrdersOf(day, rows, (kitchens.data as { id: string }[]).map((k) => k.id));
    const findings = orders.flatMap((o) => healthCheckOrder(o, HEALTH_PARAMS));
    return { summary: healthSummary(day, orders, findings, HEALTH_PARAMS.version), findings };
  } catch {
    return null;
  }
}
