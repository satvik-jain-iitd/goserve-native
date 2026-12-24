// Order alerts on the test server. Port of web lib/pushNative.ts at 62d2cf4 (story 554: a phone's device token is
// registered with POST /push/register, with its platform, so FCM or APNs can reach it; story 1991: alerts off and sign out
// remove this phone's row, never longer than `wait`).
import { getClient, server, serverFetch } from "./live";

export type Device = { platform: "android" | "ios"; token: string };
/** T3 (section 16): which app this phone row is for; the customer's body stays as it was, a staff app adds "app". */
export type PushApp = "customer" | "kitchen" | "rider" | "admin";
export async function registerDevice(d: Device, app: PushApp = "customer"): Promise<boolean> {
  try {
    const session = (await getClient().auth.getSession()).data.session?.access_token ?? "";
    const { url, key } = server();
    const res = await serverFetch(`${url}/functions/v1/push/register`, { method: "POST", headers: { "content-type": "application/json", apikey: key, authorization: `Bearer ${session}` }, body: JSON.stringify(app === "customer" ? d : { ...d, app }) });
    return res.ok && (await res.json().catch(() => null))?.ok === true;
  } catch {
    return false;
  }
}
/** True when this phone's row is gone (or it never had a token). Never throws; gives up after `wait` ms. */
export async function forgetDevice(token: string | null, wait = 2000): Promise<boolean> {
  if (!token) return true;
  const forget = async () => { const { data, error } = await getClient().rpc("push_device_forget_mine_v2", { p_token: token }); return !error && (data as { ok?: boolean } | null)?.ok === true; };
  try { return await Promise.race([forget(), new Promise<boolean>((r) => setTimeout(() => r(false), wait))]); } catch { return false; }
}
