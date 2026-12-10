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
