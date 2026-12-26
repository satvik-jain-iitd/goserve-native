// Order alerts on the test server. Port of web lib/phone.ts (savePhone, forgetPhone) and lib/pushNative.ts
// (registerNative, forgetNative) on GoServe build/locked-design: saves this phone with device_save_v1 (returning
// optional id and key via `kept`), and forgets with forgetDevice (never longer than `wait` ms).
import { getClient } from "./live";

export type Device = { platform: "android" | "ios"; token: string };
/** T3 (section 16): which app this phone row is for; staff apps say version "2" (what they speak), customer leaves it out. */
export type PushApp = "customer" | "kitchen" | "rider" | "admin";
type Answer = { ok?: boolean; id?: number; key?: string; left?: number } | null;

export async function registerDevice(
  d: Device,
  app: PushApp = "customer",
  kept?: (id: number, key: string) => void
): Promise<boolean> {
  try {
    const { data, error } = await getClient().rpc("device_save_v1", {
      p: { app, kind: d.platform, address: d.token, ...(app === "customer" ? {} : { version: "2" }) },
    });
    const got = data as Answer;
    if (error || got?.ok !== true) return false;
    if (got.id && got.key) kept?.(got.id, got.key);
    return true;
  } catch {
    return false;
  }
}
/** True when this phone's row is gone (or it never had a token). Never throws; gives up after `wait` ms. */
export async function forgetDevice(token: string | null, wait = 2000, app: PushApp = "customer"): Promise<boolean> {
  if (!token) return true;
  const forget = async () => {
    const { data, error } = await getClient().rpc("device_forget_v1", { p_address: token, p_app: app });
    return !error && (data as Answer)?.ok === true;
  };
  try { return await Promise.race([forget(), new Promise<boolean>((r) => setTimeout(() => r(false), wait))]); } catch { return false; }
}

/** The test ring (our server, Google, this phone). Null when it was sent, else the line to show. */
export async function ringTest(): Promise<string | null> {
  const { data, error } = await getClient().rpc("ring_test_v1");
  const a = data as { ok?: boolean; message?: string } | null;
  return !error && a?.ok ? null : a?.message ?? "Could not ring. Tap Ring once again.";
}
