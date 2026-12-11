// 12-S20: a kitchen's packed-bag photo mode (off, ask or must). Function: docs/ai-plan/sql/12/003_pack_photo_mode.sql.
// Any other word, no mode set, or a failed call is null, so the caller uses the default `off` (pack_photo@2, owner 11 Dec).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PackPhotoMode } from "@goserve/brain";
import { getClient } from "../live";

const MODES: readonly string[] = ["off", "ask", "must"];

export async function readPackPhotoMode(kitchenId: string, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<PackPhotoMode | null> {
  try {
    const { data, error } = await c.rpc("get_pack_photo_mode_v1", { p_kitchen: kitchenId });
    const d = data as { ok?: unknown; mode?: unknown } | null;
    const mode = d?.mode;
    return !error && d?.ok === true && typeof mode === "string" && MODES.includes(mode) ? (mode as PackPhotoMode) : null;
  } catch {
    return null;
  }
}
