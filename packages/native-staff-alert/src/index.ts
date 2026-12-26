// Shared TypeScript wrapper for GoServeStaffAlert: saves the public server URL and anon key so background alerts can
// report notice_heard_v1. Null-safe in browsers, tests, and iPhone builds.
import { Platform } from "react-native";

type Native = {
  configureServer(url: string, anon: string): boolean;
  keepPhone(id: string, key: string): boolean;
  beatPhone(): boolean;
};
const native: Native | null = Platform.OS === "android"
  ? (require("expo-modules-core") as typeof import("expo-modules-core")).requireOptionalNativeModule<Native>("GoServeStaffAlert")
  : null;

/** Save public server URL and anon key so background alerts can call notice_heard_v1. */
export function configureAlertServer(url: string, anon: string, n: Native | null = native): boolean {
  if (!n) return false;
  try { return n.configureServer(url, anon) === true; } catch { return false; }
}

/** Save the phone's device id and key so background alerts and app start can send device_beat_v1. */
export function keepPhone(id: string, key: string, n: Native | null = native): boolean {
  if (!n) return false;
  try { return n.keepPhone(id, key) === true; } catch { return false; }
}

/** Send device_beat_v1 now if id is kept and 10 minutes passed since the last beat. */
export function beatPhone(n: Native | null = native): boolean {
  if (!n) return false;
  try { return n.beatPhone() === true; } catch { return false; }
}

export type { Native as StaffAlertNative };
