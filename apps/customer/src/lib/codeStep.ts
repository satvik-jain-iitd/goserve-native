// The rules of the code step as plain functions (CR-0066, CR-0149). From web b91fcdf: lib/codeStep.ts and the code
// step of screens/OtpSheet.tsx. No React and no timers: the screen gives the clock and the store.
// The fill of the six boxes (CR-0181) is typeCode in screens/SignInSteps.tsx.

export const RESEND_S = 30;
const KEY = "gs-code-step", LIVES_MS = 10 * 60_000;

export type CodeStep = { phone: string; until: number; at: number; noSms: boolean };
type Store = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void };

/** After each send (Send code, Resend code, Get a call): the 30 seconds start again, on this phone's own clock.
 *  noSms: the server said that it sent nothing (test phase). */
export const sentStep = (phone: string, noSms = false, now = Date.now()): CodeStep => ({ phone, noSms, at: now, until: now + RESEND_S * 1000 });
/** The seconds still to wait. Read from the clock, so the wait also runs while the app is in the background. */
export const waitLeft = (until: number, now = Date.now()): number => Math.max(0, Math.ceil((until - now) / 1000));
/** Under the boxes, one thing at a time: the wait, then Resend code and Get a call. In the test phase, nothing. */
export const underBoxes = (wait: number, noSms = false): "wait" | "ways" | "none" => (noSms ? "none" : wait > 0 ? "wait" : "ways");
/** Resend code and Get a call sleep while a code is checked, and after too many sends. */
export const waysOff = (checking: boolean, error?: string): boolean => checking || error === "too_many_sends";

const WORDS: Record<string, string> = {
  wrong_code: "That code is not right. Type it again.",
  code_expired: "This code is too old. Get a new one.",
  network: "Could not reach GoServe. Try again.",
};
/** The one line for a refusal. A case that is not listed keeps the server's own words. */
export const codeWords = (e: { error: string; message: string }): string => WORDS[e.error] ?? e.message;
/** CR-0149: walnut when what was typed is wrong. Plain ink for the network and for a service that is down. */
export const isWrong = (error: string): boolean => error !== "network" && !error.endsWith("_unavailable");
/** The refusals that give the six boxes the walnut edge. */
export const boxesWrong = (error?: string): boolean => ["wrong_code", "code_expired", "no_code", "too_many_attempts"].includes(error ?? "");
/** After a refused check: a wrong code empties the boxes. An old code opens Resend code at once. */
export const afterRefusal = (error: string, until: number): { clearBoxes: boolean; until: number } =>
  ({ clearBoxes: error === "wrong_code", until: error === "code_expired" ? 0 : until });

/** The step is kept for ten minutes. Android may end the app while the SMS is read: the six boxes come back, not the welcome. */
export function loadCodeStep(store: Store | null, now = Date.now()): CodeStep | null {
  try {
    const c = JSON.parse(store?.getItem(KEY) ?? "null");
    return c && /^\d{10}$/.test(c.phone) && typeof c.at === "number" && now >= c.at && now - c.at < LIVES_MS
      ? { phone: c.phone, until: Number(c.until) || 0, at: c.at, noSms: c.noSms === true } : null;
  } catch { return null; }
}
/** null drops the kept step: signed in, Change number, or Other ways. */
export function keepCodeStep(c: CodeStep | null, store: Store | null): void {
  try { if (c) store?.setItem(KEY, JSON.stringify(c)); else store?.removeItem(KEY); } catch { /* blocked storage: the welcome, as before */ }
}
