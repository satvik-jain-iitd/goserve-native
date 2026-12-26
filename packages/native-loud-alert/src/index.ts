// The kitchen's new-order ring (web lib/push.ts at 62d2cf4, owner 1 Dec 2026): while an order waits for Accept, ring now and
// every 4 s. On Android the phone plays web's tone on the alarm volume and repeats it itself. Null-safe: in a browser, a test
// or an iPhone build (until its time-sensitive alert) start answers null and nothing rings.
import { Platform } from "react-native";

export const RING_EVERY_MS = 4000;   // web RING_EVERY_MS
type Native = { start(everyMs: number): boolean; stop(): void; once(): boolean; configureServer?(url: string, anon: string): boolean };
const native: Native | null = Platform.OS === "android" || Platform.OS === "ios"
  ? (require("expo-modules-core") as typeof import("expo-modules-core")).requireOptionalNativeModule<Native>("GoServeLoudAlert")
  : null;

/** Ring now and every `everyMs` until the returned stop. Null when nothing can ring here. */
export function startRing(everyMs: number = RING_EVERY_MS, n: Native | null = native): (() => void) | null {
  if (!n) return null;
  let ok = false;
  try { ok = n.start(Math.round(everyMs)) === true; } catch { ok = false; }
  if (!ok) return null;
  return () => { try { n.stop(); } catch { /* already quiet */ } };
}

/** Save public server URL and anon key so background alerts can call notice_heard_v1. */
export function configureAlertServer(url: string, anon: string, n: Native | null = native): boolean {
  if (!n?.configureServer) return false;
  try { return n.configureServer(url, anon) === true; } catch { return false; }
}

export type { Native as RingNative };
