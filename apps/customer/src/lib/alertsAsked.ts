// FND-0170 (S10a): the alerts ask shows once, ever (web App.tsx 360-363, d7bd1305). The mark is "1" under web's key, in the
// app's saved values. A store that cannot be read is "not asked"; one that cannot be written asks again next start, as web.
import { appStore, type InkStore } from "@goserve/ui-components";

const KEY = "gs_alerts_asked";

export const loadAsked = (store: InkStore = appStore()): boolean => {
  try { return store.getItem(KEY) === "1"; } catch { return false; }
};
export const markAsked = (store: InkStore = appStore()): void => {
  try { store.setItem(KEY, "1"); } catch { /* asked again next start */ }
};

// FND-0171 (S10b): web lib/alerts.ts 13-15 (d7bd1305). The app cannot take the phone's permission back, so "off" is the app's
// own word for this phone: "1" under gs-alerts-off. On removes it. A blocked store keeps the choice for this start only.
const OFF_KEY = "gs-alerts-off";
export const readOff = (store: InkStore = appStore()): boolean => {
  try { return store.getItem(OFF_KEY) === "1"; } catch { return false; }
};
export const writeOff = (off: boolean, store: InkStore = appStore()): void => {
  try { if (off) store.setItem(OFF_KEY, "1"); else store.removeItem(OFF_KEY); } catch { /* this start only */ }
};

/** S10c, web App.tsx 425, 428 (d7bd1305): a turn-on fails unless the phone said on and, in a live build, the server saved this
 *  phone's device (`saved`: null when there was no device token). A failed turn-on writes "off" back. */
export const turnOnFailed = (st: string, live: boolean, saved: boolean | null): boolean => st !== "on" || (live && saved !== true);

/** S10d: the words under the Account switch after a turn-on. Web App.tsx 329 (d7bd1305) ALERTS_FAILED when the phone said on but
 *  the turn-on failed; native's own blocked words when the phone was blocked before the tap; else none. */
export const ALERTS_FAILED = "Could not turn alerts on. Try again in a minute.";
/** S05-01: the first ask's own line when the set-up failed (drawing mm-007f-d). The switch in You keeps ALERTS_FAILED. */
export const FIRST_ASK_FAILED = "Alerts are not on yet. Try again.";
/** S05-01: the ask shows only on a first open (web App.tsx 1369 at b91fcdf, story 1529). */
export const askShows = (d: { needPlace: boolean; known: boolean; asked: boolean; phone: "ask" | "on" | "off" | "none" }): boolean =>
  d.needPlace && !d.known && !d.asked && d.phone === "ask";
const BLOCKED = "Alerts are blocked on this phone. Allow notifications in the phone's settings.";
export const turnOnLine = (failed: boolean, st: string, wasBlocked: boolean): string | null =>
  !failed ? null : st === "on" ? ALERTS_FAILED : wasBlocked ? BLOCKED : null;

/** N-35, web CR-0028 (daf7a671 turnOnFirst): the first ask waits for the turn-on. True keeps the step: the phone said on but the
 *  set-up did not work. A no, a yes, a throw or a set-up that does not settle in 8 s (web story 1116) moves on. */
export const firstTurnOn = async (turnOn: () => Promise<{ failed: boolean; st: string }>, waitMs = 8000): Promise<boolean> => {
  try {
    const r = await Promise.race([turnOn(), new Promise<null>((go) => setTimeout(() => go(null), waitMs))]);
    return !!r && r.failed && r.st === "on";
  } catch { return false; }
};

/** P1-15 (audit N1): web story 613 (App.tsx:454-466 at b841882c) saves the phone again at every start and after every sign
 *  in, and never asks. Off by the app's own mark, or a phone that has not said yes: nothing. Never throws: a failed save must
 *  not break the start. Gives the token that was sent, and whether the server saved it. */
type PhoneDevice = { platform: "android" | "ios"; token: string };
export async function resaveAlerts(d: {
  off: boolean; state: () => Promise<string>; token: () => Promise<PhoneDevice | null>; save: (device: PhoneDevice) => Promise<boolean>;
}): Promise<{ token: string; saved: boolean } | null> {
  if (d.off) return null;
  try {
    if ((await d.state()) !== "on") return null;
    const device = await d.token();
    if (!device) return null;
    return { token: device.token, saved: await d.save(device) };
  } catch {
    return null;
  }
}
