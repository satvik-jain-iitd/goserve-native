// F4-S20: save one seat change through set_decision_seat_v1 (docs/ai-plan/sql/F4/001; admins only).
// A known refusal says why; any other error is not_saved. A missing function or no internet is null. Never throws.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DecisionKind, SeatMode } from "@goserve/brain";
import { getClient } from "../live";

export type SeatSave = { kitchenId: string; kind: DecisionKind; mode: SeatMode; adviser?: string | null; dailyCap?: number; yesNote?: string };
type SeatWhy = "needs_owner_yes" | "not_admin" | "invalid_seat" | "not_saved";
const KNOWN: readonly SeatWhy[] = ["needs_owner_yes", "not_admin", "invalid_seat"];

export async function saveSeat(s: SeatSave, c?: Pick<SupabaseClient, "rpc">): Promise<{ ok: true; version: number } | { ok: false; why: SeatWhy } | null> {
  try {
    const { data, error } = await (c ?? getClient()).rpc("set_decision_seat_v1", {
      p_kitchen: s.kitchenId, p_kind: s.kind, p_mode: s.mode, p_adviser: s.adviser ?? null, p_daily_cap: s.dailyCap ?? 0, p_yes_note: s.yesNote ?? null,
    });
    if (error) {
      const e = error as { code?: string; message?: string };
      if (e.code === "PGRST202") return null;
      return { ok: false, why: KNOWN.find((w) => e.message?.includes(w)) ?? "not_saved" };
    }
    const ans = data as { ok?: boolean; version?: unknown } | null;
    return ans?.ok === true && Number.isInteger(ans.version) ? { ok: true, version: ans.version as number } : { ok: false, why: "not_saved" };
  } catch {
    return null;
  }
}
