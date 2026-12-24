// Finding the phone's place, shared by the customer app and the admin's kitchen pin (port of web lib/locate.ts at 62d2cf4).
// A browser's geolocation in a web build; expo-location on a phone (loaded only when asked, so a build without it still runs).
/** The phone's place, with how sure the phone is of it (metres), when it says. */
export type PhoneSpot = { lat: number; lng: number; accuracy?: number | null };

// Web lib/locate.ts at 62d2cf4 (stories 1526, 1530, 1989, 1995): why the phone did not give its place, and the true words for each cause.
// The browser's error code says which it is: 1 not allowed for this app, 2 the phone's location is off or gives no fix, 3 too slow.
// Code 1 says "blocked" only when the app's permission is denied for good (settings are the one way left). After a plain "no" to the
// phone's popup the phone can still ask, so it says that ("refused"). When the app cannot tell, the words are true for both ("either",
// then "again" on the next tap). "switchOff": the app read the phone's own switch, so it says it for sure.
export type LocWhy = "ask" | "denied" | "still" | "off" | "slow" | "none" | "either" | "again" | "refused" | "switchOff";
const WORDS: Record<LocWhy, [string, string]> = {
  ask: ["We can't see where you are right now", "Tap Use current location"],
  denied: ["Location is blocked for GoServe", "Allow location for GoServe in settings"],
  still: ["Still blocked for GoServe", "Allow location for GoServe in settings"],
  off: ["Your phone's location may be off", "Turn it on"],
  slow: ["Your phone has not found you yet", "Try again"],
  none: ["We could not find where you are", "Try again"],
  either: ["Location is off or not allowed", "Turn on location and allow GoServe in settings"],
  again: ["Still no location for GoServe", "Turn on location and allow GoServe in settings"],
  refused: ["You did not allow location", "Allow it when your phone asks"],
  switchOff: ["Your phone's location is off", "Turn it on"],
};
/** The true words for a cause: the fact, and the way out. `out` is the other way this screen offers ("search above"). */
export const locWords = (why: LocWhy, out: string): { title: string; sub: string } => ({ title: WORDS[why][0], sub: `${WORDS[why][1]}, or ${out}.` });
export const locLine = (why: LocWhy, out: string): string => { const w = locWords(why, out); return `${w.title}. ${w.sub}`; };
export const locWhy = (e: unknown, before?: LocWhy | null): LocWhy => {
  const { code, state, app, switchOff } = (e ?? {}) as { code?: unknown; state?: unknown; app?: unknown; switchOff?: unknown };
  if (switchOff === true) return "switchOff";
  if (code === 1 && state === "denied") return before === "denied" || before === "still" ? "still" : "denied";
  if (code === 1 && app === true && state === "prompt") return "refused";
  if (code === 1 && state !== "granted") return before === "either" || before === "again" ? "again" : "either";
  return code === 1 || code === 2 ? "off" : code === 3 ? "slow" : "none";
};

/**
 * What a tap needs from the phone. Web's Play app asks Android through a bridge (locationState, askLocation, locationOn);
 * the native app asks expo-location the same three questions. `inShell` false is a browser: it has no ask of its own.
 */
export type LocShell = {
  inShell: boolean;
  /** "granted", "denied" (settings are the one way left) or "prompt" (the phone can still ask). */
  state: () => Promise<string | null>;
  ask: () => Promise<string | null>;
  /** The phone's own location switch: "on", "off" or "unknown". */
  on: () => Promise<string | null>;
  /** One read. Rejects with { code: 3 } when no fix came in time, { code: 2 } when the phone gives none, { code: 1 } when not allowed. */
  read: (timeoutMs: number) => Promise<PhoneSpot>;
};

type Geo = { getCurrentPosition: (ok: (p: { coords: { latitude: number; longitude: number } }) => void, no: (e: unknown) => void, o?: object) => void };
const grant = (p: { granted?: boolean; canAskAgain?: boolean } | null | undefined): string => (p?.granted ? "granted" : p?.canAskAgain === false ? "denied" : "prompt");

/** The phone as it is: a browser's geolocation when there is one (the web build of this app), expo-location on a phone. */
export const phoneShell = (): LocShell => {
  const nav = (globalThis as { navigator?: { geolocation?: Geo; permissions?: { query: (q: { name: string }) => Promise<{ state: string }> } } }).navigator;
  const geo = nav?.geolocation;
  if (geo) {
    const state = async () => { try { return (await nav?.permissions?.query({ name: "geolocation" }))?.state ?? null; } catch { return null; } };
    return {
      inShell: false, state, ask: state, on: async () => "unknown",
      read: (timeout) => new Promise((ok, no) => geo.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), no, { enableHighAccuracy: false, timeout, maximumAge: 60_000 })),
    };
  }
  const loc = () => import("expo-location");
  return {
    inShell: true,
    state: async () => { try { return grant(await (await loc()).getForegroundPermissionsAsync()); } catch { return null; } },
    ask: async () => { try { return grant(await (await loc()).requestForegroundPermissionsAsync()); } catch { return null; } },
    on: async () => { try { return (await (await loc()).hasServicesEnabledAsync()) ? "on" : "off"; } catch { return "unknown"; } },
    read: async (timeout) => {
      let Loc: typeof import("expo-location");
      try { Loc = await loc(); } catch { throw {}; }   // no location code in this build: no cause is claimed
      try {
        const last = await Loc.getLastKnownPositionAsync({ maxAge: 60_000 });   // web: a fix up to a minute old is used
        if (last) return { lat: last.coords.latitude, lng: last.coords.longitude, accuracy: last.coords.accuracy };
      } catch { /* no kept fix: read a new one */ }
      let timer: ReturnType<typeof setTimeout> | undefined;
      const late = new Promise<never>((_, no) => { timer = setTimeout(() => no({ code: 3 }), timeout); });
      try {
        const p = await Promise.race([Loc.getCurrentPositionAsync({ accuracy: Loc.Accuracy.Balanced }), late]);
        return { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
      } catch (e) {
        throw (e as { code?: unknown } | null)?.code === 3 ? e : { code: 2 };
      } finally {
        clearTimeout(timer);
      }
    },
  };
};

/**
 * A tap's read of the phone: every screen's "Use my current location" comes here (web lib/locate.ts currentPlace).
 * On a phone the app asks first; with no yes, nothing is read, and the "no" carries the state so the words are true.
 * Allowed but the phone's switch is off: said for sure, and the read that can only fail is skipped.
 * No fix in time with location on is often only a slow first fix, so it reads once more (5 s) before it gives up.
 */
export const currentPlace = async (shell: LocShell = phoneShell()): Promise<PhoneSpot> => {
  if (shell.inShell && (await shell.state()) !== "granted" && (await shell.ask()) !== "granted") throw { code: 1, state: (await shell.state()) ?? "unknown", app: true };
  if (shell.inShell && (await shell.on()) === "off") throw { code: 2, switchOff: true };
  const code = (e: unknown) => (e as { code?: unknown } | null)?.code;
  return shell.read(10_000)
    .catch((e) => (code(e) === 3 ? shell.read(5_000) : Promise.reject(e)))
    .catch(async (e) => Promise.reject(code(e) === 1 ? { code: 1, state: (await shell.state()) ?? "unknown" } : e));
};

/**
 * The rider's watch while online (web RiderGate, story A5/1497): every fix the phone gives, and a refusal (`denied` true when
 * the phone said no to the location). A browser's watchPosition on the web build, expo-location on a phone. Returns a stop.
 */
export const watchPlace = (onSpot: (p: PhoneSpot) => void, onError: (denied: boolean) => void): (() => void) => {
  type WatchGeo = { watchPosition: (ok: (p: { coords: { latitude: number; longitude: number; accuracy?: number } }) => void, no: (e: { code?: number }) => void, o?: object) => number; clearWatch: (id: number) => void };
  const geo = (globalThis as { navigator?: { geolocation?: WatchGeo } }).navigator?.geolocation;
  if (geo?.watchPosition) {
    const id = geo.watchPosition((p) => onSpot({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }), (e) => onError(e?.code === 1), { enableHighAccuracy: true, maximumAge: 10_000 });
    return () => geo.clearWatch(id);
  }
  let stopped = false;
  let sub: { remove(): void } | null = null;
  void (async () => {
    try {
      const Loc = await import("expo-location");
      const perm = await Loc.requestForegroundPermissionsAsync();
      if (!perm.granted) { onError(true); return; }
      const s = await Loc.watchPositionAsync({ accuracy: Loc.Accuracy.High, timeInterval: 10_000, distanceInterval: 0 }, (p) => onSpot({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }));
      if (stopped) s.remove(); else sub = s;
    } catch { onError(false); }
  })();
  return () => { stopped = true; sub?.remove(); };
};

// ---- order alerts on the phone (web story 554 / 1991; the phone's own permission and device token) ----
export type AlertsState = "on" | "ask" | "blocked";
const alertsOf = (p: { granted?: boolean; canAskAgain?: boolean; status?: string } | null | undefined): AlertsState => (p?.granted || p?.status === "granted" ? "on" : p?.canAskAgain === false ? "blocked" : "ask");
/** The phone's alert permission now; "ask" where it cannot be read (a browser, a test). */
export async function alertsState(): Promise<AlertsState> {
  if ((globalThis as { navigator?: { product?: string } }).navigator?.product !== "ReactNative") return "ask";
  try { return alertsOf(await (await import("expo-notifications")).getPermissionsAsync()); } catch { return "ask"; }
}
/** Ask the phone (Android 13 and later shows its popup; before, alerts are on). */
export async function askAlerts(): Promise<AlertsState> {
  if ((globalThis as { navigator?: { product?: string } }).navigator?.product !== "ReactNative") return "ask";
  try { return alertsOf(await (await import("expo-notifications")).requestPermissionsAsync()); } catch { return "ask"; }
}
/** R4b: `read`'s answer, or null when it is slower than `ms` or fails. A slow read is left to finish on its own. */
export const orNullAfter = <T>(read: Promise<T>, ms: number): Promise<T | null> =>
  new Promise((done) => { const t = setTimeout(() => done(null), ms); read.then((v) => { clearTimeout(t); done(v); }, () => { clearTimeout(t); done(null); }); });
/** The phone's own push token (FCM on Android, APNs on an iPhone); null when the build has no push service (no Firebase file yet).
 *  R4b: a read for a forget ("forget") waits at most 2 s, then goes on with no token, so a sign out never hangs on the phone.
 *  A read for saving a row keeps no limit (a first token may need the network). */
// shortcut: a forget that gets no token in 2 s leaves the row, so this phone can still ring until the row is replaced. The
// upgrade: keep the token from the last save (as the customer's pushToken does) and forget with that.
export function deviceToken(why?: "forget"): Promise<{ platform: "android" | "ios"; token: string } | null> {
  return why === "forget" ? orNullAfter(readToken(), 2000) : readToken();
}
async function readToken(): Promise<{ platform: "android" | "ios"; token: string } | null> {
  if ((globalThis as { navigator?: { product?: string } }).navigator?.product !== "ReactNative") return null;
  try {
    const t = await (await import("expo-notifications")).getDevicePushTokenAsync();
    const token = typeof t.data === "string" ? t.data.trim() : "";
    return token && (t.type === "android" || t.type === "ios") ? { platform: t.type, token } : null;
  } catch { return null; }
}
