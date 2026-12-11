// 12-S11: send a packed-bag photo to the `pack` bucket, then its record row to order_photos.
// SQL: docs/ai-plan/sql/12/001_order_photos.sql and 002_pack_bucket.sql (3 MB a photo). by_user is left to the
// server default auth.uid(), which the insert policy checks. A Skip (path null) writes only the row.
// The answer names the failed step (upload or record) so the screen can offer "Try again"; no bucket or no table is
// null, so the app goes on without the step. Never throws (architecture 3.2).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PackPhoto } from "@goserve/brain";
import { getClient } from "../live";

export type PackSaved = { ok: true } | { ok: false; reason: "upload" | "record" };

export const rowOfPackPhoto = (p: PackPhoto): Record<string, unknown> => ({
  order_id: p.orderId, kitchen_id: p.kitchenId, path: p.path, role: p.role, bag_count: p.bagCount, width_px: p.widthPx,
  bytes: p.bytes, skipped: p.skipped, version: p.version, taken_at: p.takenAt,
});

export async function savePackPhoto(record: PackPhoto, body: ArrayBuffer | Blob | null, c: Pick<SupabaseClient, "from" | "storage"> = getClient()): Promise<PackSaved | null> {
  try {
    if (record.path !== null) {
      if (!body) return { ok: false, reason: "upload" };   // a path with no photo is never sent as an empty file
      const up = await c.storage.from("pack").upload(record.path, body, { contentType: "image/jpeg", upsert: false });
      if (up.error) {
        const e = up.error as { message?: string; error?: string };
        return e.error === "Bucket not found" || e.message === "Bucket not found" ? null : { ok: false, reason: "upload" };
      }
    }
    const ins = await c.from("order_photos").insert(rowOfPackPhoto(record));
    if (ins.error) return (ins.error as { code?: string }).code === "PGRST205" ? null : { ok: false, reason: "record" };
    return { ok: true };
  } catch {
    return null;
  }
}
