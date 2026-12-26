// The rider's place while online (web RiderGate, story A5, 1497, 1686; DEC-20).
// On Android the phone's own service reads the place and sends web's rider_ping every 10 s, so it goes on with the screen off
// or Google Maps in front. Where that service is not there (an iPhone build for now, a browser, a test) the screen's own watch
// does it exactly as web's page does: the first place at once, then every 10 s, the last place again when no new one comes.
import { livePush, liveStaff, server } from "@goserve/api-client";
import { dutyServiceHere, startDutyService, setDutyToken, type DutyHeard, type DutyStart } from "@goserve/native-rider-location";
import { keepPhone } from "@goserve/native-staff-alert";
import { askAlerts, deviceToken, watchPlace, type PhoneSpot } from "@goserve/shared-utils";

/** The words of the "online" notification (native only; web has no such notice). */
export const DUTY_NOTE = { title: "Aap online hain", text: "Aapki location customer ko dikh rahi hai. Offline karte hi band ho jayegi." };

export type DutyOn = { spot(): void; off(denied: boolean): void };
export type DutyDeps = {
  here(): boolean;
  askPlace(): Promise<boolean>;
  askAlerts(): Promise<unknown>;
  saveRow(): Promise<unknown>;
  token(fresh: boolean): Promise<string | null>;
  watchToken(onToken: (t: string) => void): () => void;
  server(): { url: string; key: string };
  start(o: DutyStart, h: DutyHeard): (() => void) | null;
  setToken(t: string): void;
  watch(onSpot: (p: PhoneSpot) => void, onError: (denied: boolean) => void): () => void;
  send(lat: number, lng: number): unknown;
  now(): number;
  every(f: () => void, ms: number): () => void;
};

/** The phone's location permission for the app in front ("while in use"), asked once; false when refused. */
async function askPlace(): Promise<boolean> {
  try {
    const Loc = await import("expo-location");
    return (await Loc.requestForegroundPermissionsAsync()).granted === true;
  } catch { return false; }
}

const PHONE: DutyDeps = {
  here: dutyServiceHere,
  askPlace,
  askAlerts,
  // R3: this phone's row for the rider app (T3), so the server can ring a trip with the app closed.
  saveRow: async () => { const t = await deviceToken(); return t ? livePush.registerDevice(t, "rider", (id, key) => keepPhone(String(id), key)) : false; },
  token: (fresh) => liveStaff.riderToken(fresh),
  watchToken: (f) => liveStaff.watchRiderToken(f),
  server,
  start: startDutyService,
  setToken: setDutyToken,
  watch: watchPlace,
  send: (lat, lng) => liveStaff.sendLocation(lat, lng),
  now: () => Date.now(),
  every: (f, ms) => { const id = setInterval(f, ms); return () => clearInterval(id); },
};

/** The screen's own watch, as web's RiderGate effect. */
function screenWatch(on: DutyOn, d: DutyDeps): () => void {
  let lastSent: number | null = null;
  let last: { lat: number; lng: number } | null = null;
  const send = () => { if (!last || !liveStaff.shouldSendLocation(lastSent, d.now())) return; lastSent = d.now(); void d.send(last.lat, last.lng); };
  const stop = d.watch((p) => { on.spot(); last = { lat: p.lat, lng: p.lng }; send(); }, (denied) => { last = null; on.off(denied); });
  const again = d.every(send, 1_000);   // web: a 1 s check keeps the gap within a second of 10 s
  return () => { stop(); again(); };
}

/** Share the rider's place while online. Returns a stop (offline, signed out, the screen gone). */
export function shareDutyPlace(on: DutyOn, d: DutyDeps = PHONE): () => void {
  if (!d.here()) return screenWatch(on, d);
  let stopped = false;
  let stop: (() => void) | null = null;
  void (async () => {
    const r = await serviceTry(on, d);
    if (stopped) { if (typeof r === "function") r(); return; }
    stop = r === "refused" ? null : r ?? screenWatch(on, d);   // refused: the line shows and nothing asks again until the next try
  })();
  return () => { stopped = true; stop?.(); stop = null; };
}

/** The phone's own service, or null when it cannot run here (then the screen's watch takes over). */
async function serviceTry(on: DutyOn, d: DutyDeps): Promise<(() => void) | "refused" | null> {
  if (!(await d.askPlace())) { on.off(true); return "refused"; }   // web story 1497: the phone refused, the rider is told
  // P1-27: Android 13+ draws no card without it (the new-trip ring, "Aap online hain"). Android asks only while it may.
  let alerts: unknown = null;
  try { alerts = await d.askAlerts(); } catch { /* a no, or no answer: the service starts all the same */ }
  // R3: alerts on: save the phone's row for the rider app. Never waited for, and a failure never stops Go online.
  if (alerts === "on") void (async () => d.saveRow())().catch(() => {});
  const token = await d.token(false);
  if (!token) return null;
  const { url, key } = d.server();
  let asking = false;
  const off = d.start({ url, key, token, title: DUTY_NOTE.title, text: DUTY_NOTE.text }, {
    spot: () => on.spot(),
    off: (denied) => on.off(denied),
    needToken: () => {
      if (asking) return;
      asking = true;
      void d.token(true).then((t) => { if (t) d.setToken(t); }).finally(() => { asking = false; });
    },
  });
  if (!off) return null;
  const unwatch = d.watchToken(d.setToken);
  return () => { unwatch(); off(); };
}
