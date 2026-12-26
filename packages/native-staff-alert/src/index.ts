// Shared TypeScript wrapper for GoServeStaffAlert: saves the public server URL and anon key so background alerts can
// report notice_heard_v1. Null-safe in browsers, tests, and iPhone builds.
import { Platform } from "react-native";

type Native = { configureServer(url: string, anon: string): boolean };
const native: Native | null = Platform.OS === "android"
  ? (require("expo-modules-core") as typeof import("expo-modules-core")).requireOptionalNativeModule<Native>("GoServeStaffAlert")
  : null;

/** Save public server URL and anon key so background alerts can call notice_heard_v1. */
export function configureAlertServer(url: string, anon: string, n: Native | null = native): boolean {
  if (!n) return false;
  try { return n.configureServer(url, anon) === true; } catch { return false; }
}

export type { Native as StaffAlertNative };
