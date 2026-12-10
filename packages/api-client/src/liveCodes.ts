// The hand-over codes on the test server. Port of web at 62d2cf4: lib/handoverCode.ts (story 1666/1667/1669/1319/1942:
// the switches, the rider's pick-up code, the kitchen's and the rider's checks, the code length) and lib/deliveryCode.ts
// (story 1668/1941: the customer's drop code, read every 30 s until one comes). Any answer that is not a code gives null:
// the screen stays as it is today, with no box and no error text.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClient } from "./live";

type Rpc = Pick<SupabaseClient, "rpc">;
const isCode = (c: unknown): c is string => typeof c === "string" && /^\d{4,6}$/.test(c);

/** A code switch; any failed read means off. */
export async function codeSwitch(name: "pickup_code_on" | "drop_code_on", c: Rpc = getClient()): Promise<boolean> {
  try { const r = await c.rpc(name); return !r.error && r.data === true; } catch { return false; }
}
/** The rider's pick-up code for a Ready order, only while the kitchen switch is on. */
export async function pickupCode(orderId: string, c: Rpc = getClient()): Promise<string | null> {
  try {
    if (!(await codeSwitch("pickup_code_on", c))) return null;
    const { data, error } = await c.rpc("order_code_v1", { p_order_id: orderId });
    const d = data as { ok?: boolean; role?: string; pickup_code?: unknown } | null;
    return !error && d?.ok === true && d.role === "rider" && isCode(d.pickup_code) ? d.pickup_code : null;
  } catch { return null; }
}
/** The customer's drop code while the order is on the way. */
export async function dropCode(orderId: string, c: Rpc = getClient()): Promise<string | null> {
  const { data, error } = await c.rpc("order_code_v1", { p_order_id: orderId });
  const d = data as { ok?: boolean; drop_code?: unknown } | null;
  return !error && d?.ok === true && isCode(d.drop_code) ? d.drop_code : null;
}
export const CODE_EVERY_MS = 30_000;
/** Reads at once, then every 30 s until a code comes; a failed read waits for the next turn. Returns stop(). */
export function pollCode(read: () => Promise<string | null>, give: (code: string) => void, everyMs = CODE_EVERY_MS): () => void {
  let live = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const turn = async () => {
    let got: string | null = null;
    try { got = await read(); } catch { /* no box yet */ }
    if (!live) return;
    if (got) { give(got); return; }
    timer = setTimeout(turn, everyMs);
  };
  void turn();
  return () => { live = false; clearTimeout(timer); };
}
/** Story 1942: how many digits this order's codes have; anything unclear is the current 6. */
export const parseCodeLength = (v: unknown): number => (typeof v === "number" && Number.isInteger(v) && v >= 4 && v <= 6 ? v : 6);
export async function codeLength(orderId: string, c: Rpc = getClient()): Promise<number> {
  try { const { data, error } = await c.rpc("order_code_len_v1", { p_order: orderId }); return error ? 6 : parseCodeLength(data); } catch { return 6; }
}

export type CodeAnswer = { kind: "ok" } | { kind: "wrong" } | { kind: "locked" } | { kind: "off" } | { kind: "net" } | { kind: "other"; message: string };
async function sendCode(fn: string, args: Record<string, string | null>, c: Rpc): Promise<CodeAnswer> {
  try {
    const { data, error } = await c.rpc(fn, args);
    const d = data as { ok?: boolean; error?: string; message?: string } | null;
    if (error || !d || typeof d !== "object") return { kind: "net" };
    if (d.ok === true) return { kind: "ok" };
    if (d.error === "wrong_code") return { kind: "wrong" };
    if (d.error === "code_locked") return { kind: "locked" };
    if (d.error === "switch_off") return { kind: "off" };
    return { kind: "other", message: d.message || "We could not check the code. Check your internet and type it again." };
  } catch { return { kind: "net" }; }
}
/** The kitchen types the rider's code. */
export const kitchenHandover = (orderId: string, code: string, c: Rpc = getClient()) => sendCode("kitchen_handover_v1", { p_order: orderId, p_code: code }, c);
/** Story 1669: the rider types the customer's code at the door; the right code delivers with the way it was paid. */
export const riderDeliver = (orderId: string, code: string, method: string, c: Rpc = getClient()) => sendCode("rider_deliver_v1", { p_order: orderId, p_code: code, p_method: method }, c);
/** Story 1319: Money not collected while the customer code is on; the right code delivers with the money-due mark. */
export const riderMoneyDue = (orderId: string, code: string, reason: string, note: string | null, c: Rpc = getClient()) => sendCode("rider_money_not_collected_v1", { p_order: orderId, p_code: code, p_reason: reason, p_note: note }, c);
