// The sign-in code from the SMS without typing. On Android, Google's SMS User Consent sheet asks the user to allow the one
// message, and its code fills the boxes. Null-safe: in a browser, a test or an iPhone (which offers the code above the
// keyboard by itself) it answers null and the boxes work as web's: typed, or picked from the keyboard.
import { Platform } from "react-native";

type Native = { listen(): Promise<string | null>; stop(): void };
const native: Native | null = Platform.OS === "android"
  ? (require("expo-modules-core") as typeof import("expo-modules-core")).requireOptionalNativeModule<Native>("GoServeSmsCode")
  : null;

/** The first run of exactly `length` digits in an SMS ("Your GoServe code is 482913."), or null. */
export function codeIn(text: string | null | undefined, length = 6): string | null {
  const m = (text ?? "").match(new RegExp(`(?:^|\\D)(\\d{${length}})(?!\\d)`));
  return m ? m[1] : null;
}

/** Wait for the SMS (up to 5 minutes) and give its code; null when there is none, the user said no, or stopSmsCode ran. */
export async function readSmsCode(length = 6, n: Native | null = native): Promise<string | null> {
  if (!n) return null;
  try { return codeIn(await n.listen(), length); } catch { return null; }
}

/** Stop waiting (the code step closed, a new code was asked for). */
export function stopSmsCode(n: Native | null = native): void {
  try { n?.stop(); } catch { /* not waiting */ }
}

export type { Native as SmsNative };
