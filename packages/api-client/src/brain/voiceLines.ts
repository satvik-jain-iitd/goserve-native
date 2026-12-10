// 8-S15: save one voice log line into voice_lines (proposal docs/ai-plan/sql/8/001_voice_lines.sql). Text only, never audio.
// Named fields only, never a spread, so an audio field or a name can never leave the phone.
// True when saved, null when not (no table yet, refused, offline): never a throw (architecture.md 3.2).
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "../live";

export type VoiceLogLine = {
  kitchenId: string;
  at: string;
  transcript: string;
  command: string;
  dishId: string | null;
  number: number | null;
  confirmed: boolean | null;
  paramsVersion: string;
  heardBy: string;
  ms: number | null;
};

export function voiceRowOf(l: VoiceLogLine): Record<string, unknown> {
  return {
    kitchen_id: l.kitchenId,
    at: l.at,
    transcript: l.transcript,
    command: l.command,
    dish_id: l.dishId,
    number: l.number,
    confirmed: l.confirmed,
    params_version: l.paramsVersion,
    heard_by: l.heardBy,
    ms: l.ms,
  };
}

export async function saveVoiceLine(l: VoiceLogLine, c: Pick<SupabaseClient, "from"> = getClient()): Promise<true | null> {
  try {
    const { error } = await c.from("voice_lines").insert(voiceRowOf(l));
    return error ? null : true;
  } catch {
    return null;
  }
}
