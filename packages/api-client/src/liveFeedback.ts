// The feedback note on the test server. Port of web at 62d2cf4: lib/feedback.ts (the report, the queue kept on the phone,
// story S-B / 2004) and lib/orders.ts sendFeedback (rpc feedback_save_v3; a note with no network, a lapsed sign-in or a
// busy server is kept and sent later; any other refusal is for good and shows its line).
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateUUID } from "@goserve/shared-utils";
import { getClient, savedValues, type KeyValue } from "./live";
import { NO_INTERNET, PlaceError } from "./liveOrder";

export const DOING = ["ordering", "cooking", "delivering", "watching ops", "installing", "other"] as const;
export type Doing = (typeof DOING)[number];
export const TEXT_MAX = 300;
export const CUSTOMER_MAX = 500;
export const SENT_CARD = { title: "Sent. Thank you.", line: "The GoServe team reads every note. Yours makes the app better for everyone." };
export const SAVED_CARD = { title: "Saved on this phone.", line: "It goes to the team the moment you are back online." };
const QUEUE_KEY = "gs-feedback-queue";
const QUEUE_MAX = 5;
const FEEDBACK_FAILED = "Could not send the note. Try again.";

export type Report = { role: string; screen: string; order_id: string; doing: Doing; text: string; context: Record<string, unknown>; note_id: string };
export function buildReport(i: { text: string; doing: Doing; role: string; screen: string; order: { id: string; status: string } | null; build: string; online: boolean; now: Date; topic?: string }): Report {
  const text = i.text.trim().slice(0, i.role === "customer" ? CUSTOMER_MAX : TEXT_MAX);
  if (!text) throw new Error("Please tell us what happened.");
  return {
    role: i.role, screen: i.screen, order_id: i.order?.id ?? "", doing: i.doing, text, note_id: generateUUID(),
    context: { ...(i.topic ? { topic: i.topic } : {}), order_status: i.order?.status ?? "", build: i.build, online: i.online, at: i.now.toISOString() },
  };
}
/** The person comes from the sign-in, never from the report. Answers the note's id; throws PlaceError ("network" keeps the note). */
export async function sendFeedback(r: Report, c: Pick<SupabaseClient, "rpc"> = getClient()): Promise<string> {
  let res: { data: unknown; error: unknown; status?: number };
  try {
    res = await c.rpc("feedback_save_v3", { p_role: r.role === "admin" ? "ops" : r.role, p_screen: r.screen, p_order: r.order_id || null, p_doing: r.doing, p_text: r.text, p_context: r.context, p_note: r.note_id });
  } catch {
    throw new PlaceError(NO_INTERNET, "network");
  }
  if (res.error) {
    const st = res.status ?? 0;
    if (st === 0 || st === 401 || st === 408 || st === 429 || st >= 500) throw new PlaceError(NO_INTERNET, "network");
    throw new PlaceError(FEEDBACK_FAILED, `http_${st}`);
  }
  const a = res.data as { ok?: boolean; id?: string; error?: string; message?: string } | null;
  if (a?.ok && a.id) return a.id;
  throw new PlaceError(a?.message || FEEDBACK_FAILED, a?.error ?? "unknown");
}

const store = (): KeyValue | null => savedValues();
const readQueue = (s: KeyValue): Report[] => { try { return JSON.parse(s.getItem(QUEUE_KEY) ?? "[]"); } catch { return []; } };
/** Keep the note on the phone until it is online (the last five). False when nothing could be kept. */
export function queueReport(r: Report, s: KeyValue | null = store()): boolean {
  if (!s) return false;
  try { s.setItem(QUEUE_KEY, JSON.stringify([...readQueue(s), r].slice(-QUEUE_MAX))); return true; } catch { return false; }
}
/** Send the kept notes in order; stop at the first network failure and keep the rest. Answers how many are left. */
export async function flushQueue(send: (r: Report) => Promise<unknown> = (r) => sendFeedback(r), s: KeyValue | null = store()): Promise<number> {
  if (!s) return 0;
  const queue = readQueue(s);
  let sent = 0;
  for (const r of queue) {
    try { await send(r); sent++; } catch (e) { if (e instanceof PlaceError && e.code !== "network") sent++; else break; }   // a named refusal is for good
  }
  const left = queue.slice(sent);
  try { if (left.length) s.setItem(QUEUE_KEY, JSON.stringify(left)); else s.removeItem(QUEUE_KEY); } catch { /* as it was */ }
  return left.length;
}
