// The rider's place while online, from the phone's own service (DEC-20). On Android a foreground service reads the place and
// sends web's rider_ping every 10 s itself, so it goes on with the screen off or Google Maps in front. Null-safe: in a
// browser, a test or an iPhone build start answers null and the rider screen's own watch sends the place, as web's page does.
import { Platform } from "react-native";

export type DutyStart = { url: string; key: string; token: string; title: string; text: string };
export type DutyHeard = {
  /** A place from the phone (the service has sent it, or will at the next 10 s). */
  spot(p: { lat: number; lng: number; accuracy: number | null }): void;
  /** The place stopped; `denied` when the phone refused the location (web story 1497 shows a line only then). */
  off(denied: boolean): void;
  /** The service's token ends soon or was refused: hand in a new one with setDutyToken. */
  needToken(): void;
  sent?(ok: boolean, code: number): void;
};
type Sub = { remove(): void };
type Native = {
  start(o: Record<string, string>): boolean;
  setToken(t: string): void;
  stop(): void;
  running(): boolean;
  setBubble?(s: Record<string, unknown> | null): void;
  bubbleAllowed?(): string;
  openBubbleSetting?(): void;
  addListener(event: string, f: (e: Record<string, unknown>) => void): Sub;
};
const native: Native | null = Platform.OS === "android" || Platform.OS === "ios"
  ? (require("expo-modules-core") as typeof import("expo-modules-core")).requireOptionalNativeModule<Native>("GoServeRiderLocation")
  : null;

/** True on Android, where the service runs; elsewhere the rider screen's own watch sends the place. */
export const dutyServiceHere = (): boolean => native !== null && Platform.OS === "android";

/** Start the service. A stop when it runs; null when it cannot (no module, an iPhone build, the location not allowed). */
export function startDutyService(o: DutyStart, h: DutyHeard, n: Native | null = native): (() => void) | null {
  if (!n) return null;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const subs: Sub[] = [];
  try {
    subs.push(n.addListener("onSpot", (e) => { const lat = num(e.lat), lng = num(e.lng); if (lat !== null && lng !== null) h.spot({ lat, lng, accuracy: num(e.accuracy) }); }));
    subs.push(n.addListener("onOff", (e) => h.off(e.denied === true)));
    subs.push(n.addListener("onNeedToken", () => h.needToken()));
    subs.push(n.addListener("onSend", (e) => h.sent?.(e.ok === true, num(e.code) ?? -1)));
  } catch { /* no events: the service still sends */ }
  let ok = false;
  try { ok = n.start({ url: o.url, key: o.key, token: o.token, title: o.title, text: o.text }) === true; } catch { ok = false; }
  if (!ok) { subs.forEach((s) => s.remove()); return null; }
  return () => { subs.forEach((s) => s.remove()); try { n.stop(); } catch { /* already stopped */ } };
}

/** Hand the service the rider's new sign-in token. */
export function setDutyToken(t: string, n: Native | null = native): void {
  if (t) try { n?.setToken(t); } catch { /* not running */ }
}

export type { Native as DutyNative };

// ---- The rider bubble over other apps (DEC-29): drawn by the phone, from the state the rider app sends ----

export type BubbleStep = "waiting" | "new" | "pickup" | "code" | "packets" | "far" | "near" | "door" | "location";
export type BubbleCard = {
  kicker: string; no: string | null; title: string; lines: string[];
  moneyLabel: string | null; money: string | null; code: string | null;
  callLabel: string | null; call: string | null;
};
export type BubbleState = {
  step: BubbleStep; pill: string | null; warn: boolean; count: number;
  card: BubbleCard | null; orderId: string | null; night: boolean;
};
/** yes: Android allows it; no: the rider has not turned it on yet; never: this phone cannot (Android Go), or not Android. */
export type BubbleAllowed = "yes" | "no" | "never";

/** Expo's bridge (expo-modules-core 58, FrontendConverter.cpp, AnyFrontendConvert) throws on a null or undefined inside an
 *  object, and every card has one (FND-0167). So each one is left out, at any depth; Kotlin's BubbleState.of reads a
 *  missing key as null. */
const noNulls = (v: unknown): unknown =>
  Array.isArray(v) ? v.filter((x) => x != null).map(noNulls)
    : v !== null && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x != null).map(([k, x]) => [k, noNulls(x)]))
    : v;

/** Show this state when GoServe is not on the screen; null takes the bubble away. */
export function setDutyBubble(s: BubbleState | null, n: Native | null = native): void {
  try { n?.setBubble?.(s && (noNulls(s) as Record<string, unknown>)); }
  catch (e) { console.warn("setDutyBubble:", e instanceof Error ? e.message : String(e)); }   // the message only: the state holds a phone number
}
export function bubbleAllowed(n: Native | null = native): BubbleAllowed {
  if (!n) return "never";   // the iPhone module answers "never" itself
  try { const a = n.bubbleAllowed?.(); return a === "yes" || a === "no" ? a : "never"; } catch { return "never"; }
}
/** Android's list of apps that may show over others (Android 11+ opens the list, not GoServe's own page). */
export function openBubbleSetting(n: Native | null = native): void {
  try { n?.openBubbleSetting?.(); } catch { /* no setting here */ }
}
/** The bubble's taps: Open GoServe (the app comes to the front on that order) and the drag to the cross. */
export function watchBubble(h: { open?(orderId: string | null): void; hidden?(): void }, n: Native | null = native): () => void {
  if (!n) return () => {};
  const subs: Sub[] = [];
  try {
    subs.push(n.addListener("onBubbleOpen", (e) => h.open?.(typeof e.orderId === "string" ? e.orderId : null)));
    subs.push(n.addListener("onBubbleHidden", () => h.hidden?.()));
  } catch { /* no events */ }
  return () => subs.forEach((s) => s.remove());
}
