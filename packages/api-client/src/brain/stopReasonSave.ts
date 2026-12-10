// A2-S16: save a picked reason after the order stopped, through save_stop_reason_v1
// (proposal docs/ai-plan/sql/A2/002_save_stop_reason_v1.sql). True when saved, null when not (no function yet, refused,
// offline): never a throw, because the order has already stopped. A bad pick is refused before any call.
// The rpc with a jsonb answer copies riderMoneyNotCollected in ../liveStaff.ts. Nothing calls it until a screen story
// (A2-S18 to A2-S21) gets the owner's yes.
import type { SupabaseClient } from "@supabase/supabase-js";
// ponytail: deep import until `export * from "./stopReason";` is in packages/brain/src/index.ts; then import from "@goserve/brain".
import { stopCodeFits, type StopCode } from "@goserve/brain/src/stopReason";
import { getClient } from "../live";

const MAX_WORDS = 200;

export async function saveStopReason(
  orderId: string,
  actor: "customer" | "kitchen" | "rider" | "admin",
  code: StopCode,
  words: string | null,
  c: Pick<SupabaseClient, "rpc"> = getClient(),
): Promise<true | null | { refused: string }> {
  if (!stopCodeFits(code, actor)) return { refused: "Pick a reason from the list." };
  const kept = code === "other" ? words?.trim() || null : null;
  if (kept && kept.length > MAX_WORDS) return { refused: "Use 200 letters or fewer." };
  try {
    const { data, error } = await c.rpc("save_stop_reason_v1", { p_order: orderId, p_code: code, p_words: kept });
    return !error && (data as { ok?: boolean } | null)?.ok === true ? true : null;
  } catch {
    return null;
  }
}
