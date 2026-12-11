// F6-S12: save one consent yes or no through consent_set_v1, and read the caller's own consent lines
// (docs/ai-plan/sql/F6/001, 002; the server policy keeps each person to their own rows). Null on any error, never throws.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConsentLine, PurposeId } from "@goserve/brain";
import { getClient } from "../live";

type Client = Pick<SupabaseClient, "from" | "rpc">;
type Row = { user_id: string; role: string; purpose: string; notice_version: string; given: boolean; at: string };
const CONSENT_COLS = "user_id, role, purpose, notice_version, given, at";

export const consentLineOfRow = (r: Row): ConsentLine => ({
  userId: r.user_id, role: r.role as ConsentLine["role"], purpose: r.purpose as PurposeId, noticeVersion: r.notice_version, given: r.given, at: r.at,
});

export async function saveConsent(purpose: PurposeId, given: boolean, noticeVersion: string, c?: Pick<Client, "rpc">): Promise<true | null> {
  try {
    const { data, error } = await (c ?? getClient()).rpc("consent_set_v1", { p_purpose: purpose, p_given: given, p_notice_version: noticeVersion });
    return !error && (data as { ok?: boolean } | null)?.ok === true ? true : null;
  } catch {
    return null;
  }
}

export async function readMyConsent(c?: Pick<Client, "from">): Promise<ConsentLine[] | null> {
  try {
    const { data, error } = await (c ?? getClient()).from("consent_lines").select(CONSENT_COLS).order("at", { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return (data as Row[]).map(consentLineOfRow);
  } catch {
    return null;
  }
}
