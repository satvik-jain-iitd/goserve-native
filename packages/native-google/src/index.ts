// Sign in with Google through the phone's own account sheet: Android's Credential Manager (web's W6 / ADR-029); the iPhone
// answers "noservices" until its build. The answer is "token nonce", or one cause word: cancelled, noaccount, noservices,
// failed. Null where the module is not in the build (a browser, a test): the caller then says Google does not work here.
import { Platform } from "react-native";

type Native = { signIn(webClientId: string): Promise<string> };
// Loaded only on a phone: the module system is not there in a browser or a test.
const native: Native | null = Platform.OS === "android" || Platform.OS === "ios"
  ? (require("expo-modules-core") as typeof import("expo-modules-core")).requireOptionalNativeModule<Native>("GoServeGoogle")
  : null;

export const googleSheetHere = (): boolean => !!native;
export async function askGoogle(webClientId: string): Promise<string | null> {
  if (!native) return null;
  try { return await native.signIn(webClientId); } catch { return "failed"; }
}
