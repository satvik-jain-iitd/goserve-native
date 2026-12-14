// H1: the Health page's live check, a port of web app/src/lib/health.ts:13-23 (checkSupabase, origin/main d7bd1305): read one
// menu row with the public key, the same read the customer screen does, and answer OK or FAIL with the time. Nothing is written.
// Web's n8n and Jev rows (health.ts:25-49) need its order webhook address and demo token (VITE_ORDER_URL, VITE_DEMO_TOKEN),
// which the native apps do not carry, so a live build shows the Supabase row only.
import type { Check } from "../screens/HealthScreen";

const WAIT_MS = 5000;
type Fetch = (url: string, init?: { headers?: Record<string, string> }) => Promise<{ ok: boolean; status: number }>;

export async function checkSupabase(fetchFn: Fetch, url: string, key: string, now: () => number = Date.now): Promise<Check> {
  const t0 = now();
  try {
    const res = await Promise.race([
      fetchFn(`${url}/rest/v1/menu_items?select=id&limit=1`, { headers: { apikey: key } }),
      new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), WAIT_MS)),
    ]);
    const ms = Math.round(now() - t0);
    return res.ok ? { name: "Supabase", ok: true, ms } : { name: "Supabase", ok: false, ms, note: `Unexpected answer (${res.status}).` };
  } catch {
    return { name: "Supabase", ok: false, ms: null, note: "No answer." };
  }
}
