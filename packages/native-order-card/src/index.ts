// The live order card on the notification shade (web's Play app, item 39): the step word, a line, the minutes, the five
// steps, the door PIN and one call button. Null-safe: in a browser, a test or an iPhone build it draws nothing.
import { Platform } from "react-native";

export type OrderCard = { orderId: string; status: string; minutes?: string | null; kitchen?: string | null; line?: string | null; pin?: string | null; riderPhone?: string | null; kitchenPhone?: string | null; supportPhone?: string | null };
type Native = { show(card: Record<string, string | null>): boolean; clear(orderId: string): void };
const native: Native | null = Platform.OS === "android" || Platform.OS === "ios"
  ? (require("expo-modules-core") as typeof import("expo-modules-core")).requireOptionalNativeModule<Native>("GoServeOrderCard")
  : null;

/** Draw or update the order's card. False when nothing was drawn (no module, an unknown status, no alert permission). */
export function showOrderCard(c: OrderCard): boolean {
  if (!native) return false;
  try {
    return native.show({ orderId: c.orderId, status: c.status, minutes: c.minutes ?? null, kitchen: c.kitchen ?? null, line: c.line ?? null, pin: c.pin ?? null, riderPhone: c.riderPhone ?? null, kitchenPhone: c.kitchenPhone ?? null, supportPhone: c.supportPhone ?? null });
  } catch { return false; }
}
export function clearOrderCard(orderId: string): void { try { native?.clear(orderId); } catch { /* nothing to clear */ } }
