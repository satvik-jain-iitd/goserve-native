// 12-S12: the packed-bag photos of one order, each with a short signed link. Table: docs/ai-plan/sql/12/001_order_photos.sql.
// A Skip row has no photo and is left out. A link that fails drops only that photo. A failed read is null (architecture 3.2).
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

// How long a photo link works, in seconds. Not a decision number: only the life of a link.
export const PACK_LINK_SECONDS = 600;
export type PackPhotoView = { path: string; takenAt: string; bagCount: number | null; url: string };

type Row = { path: string | null; taken_at: string; bag_count: number | null; skipped: boolean };

export async function readOrderPackPhotos(orderId: string, c: Pick<SupabaseClient, "from" | "storage"> = getClient()): Promise<PackPhotoView[] | null> {
  try {
    const r = await c.from("order_photos").select("path, taken_at, bag_count, skipped").eq("order_id", orderId).order("taken_at");
    if (r.error || !Array.isArray(r.data)) return null;
    const views = await Promise.all((r.data as unknown as Row[]).filter((x) => !x.skipped && x.path).map(async (x) => {
      try {
        const l = await c.storage.from("pack").createSignedUrl(x.path as string, PACK_LINK_SECONDS);
        return l.error || !l.data?.signedUrl ? null : { path: x.path as string, takenAt: x.taken_at, bagCount: x.bag_count ?? null, url: l.data.signedUrl };
      } catch {
        return null;   // one link that throws drops only its photo
      }
    }));
    return views.filter((v): v is PackPhotoView => v !== null);
  } catch {
    return null;
  }
}
