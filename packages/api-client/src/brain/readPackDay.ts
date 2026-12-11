// 12-S21: one kitchen's photo and Skip records of one India day, for the share of 12-S05.
// Table: docs/ai-plan/sql/12/001_order_photos.sql. by_user is never asked for. A failed read is null (architecture 3.2).
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, type PackPhoto } from "@goserve/brain";
import { getClient } from "../live";

export const PACK_DAY_COLS = "order_id, kitchen_id, taken_at, role, path, bag_count, width_px, bytes, skipped, version";

export const packPhotoOfRow = (r: Record<string, unknown>): PackPhoto => ({
  orderId: r.order_id as string, kitchenId: r.kitchen_id as string, takenAt: r.taken_at as string, role: r.role as PackPhoto["role"],
  path: (r.path as string | null) ?? null, bagCount: (r.bag_count as number | null) ?? null, widthPx: (r.width_px as number | null) ?? null,
  bytes: (r.bytes as number | null) ?? null, skipped: r.skipped === true, version: r.version as PackPhoto["version"],
});

export async function readPackRecordsOfDay(kitchenId: string, day: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<PackPhoto[] | null> {
  try {
    const r = await c.from("order_photos").select(PACK_DAY_COLS).eq("kitchen_id", kitchenId)
      .gte("taken_at", `${day}T00:00:00+05:30`).lt("taken_at", `${addDays(day, 1)}T00:00:00+05:30`);
    if (r.error || !Array.isArray(r.data)) return null;
    return (r.data as unknown as Record<string, unknown>[]).map(packPhotoOfRow);
  } catch {
    return null;
  }
}
