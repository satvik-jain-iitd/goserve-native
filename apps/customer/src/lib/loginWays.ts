// Which ways beside Google the welcome shows (web App.tsx 148-190 at 62d2cf4): the admin's two switches (settings rows
// otp_login_on and email_login_on), and for the mobile way a code that can reach a number at all (story 1959).
// Live only: with the sample data the caller's own value stands. Today that is Google alone; CR-0052 says mobile alone.
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { liveAuth } from "@goserve/api-client";
import type { WelcomeWay, WelcomeWays } from "../screens/WelcomeScreen";

/** CR-0052 (web lib/otpGate.ts waysShown, b91fcdf). A way not given takes its default: mobile on, email off, Google off.
 *  mobile true means switched on and able to send a code (story 1959). Only the ways that are on show, in this order; with
 *  none ready Google shows, so no one is locked out. otherWays false: one way only, so no "Other ways to sign in".
 *  `drawn` is the order on the page (OtpSheet.tsx:199): of two ways, Google comes first. The filled button is mobile.
 *  A way the server has not answered for yet is left out by the hook, so "not read yet" means mobile alone.
 *  The hook below does not read Google's switch yet. */
export function signInWays({ email = false, mobile = true, google = false }: Partial<Record<WelcomeWay, boolean>> = {}): { listed: WelcomeWay[]; drawn: WelcomeWay[]; otherWays: boolean } {
  const on = { email, mobile, google };
  const listed: WelcomeWay[] = (["email", "mobile", "google"] as const).filter((k) => on[k]);
  if (!listed.length) listed.push("google");
  const drawn: WelcomeWay[] = listed.length === 2 && listed.includes("google") ? ["google", listed.find((k) => k !== "google")!] : listed;
  return { listed, drawn, otherWays: listed.length > 1 };
}

/** What the server has said so far. undefined: no answer yet, the key is left out. null: it could not be read
 *  (then the last read, then off). `ready`: a code can reach a number; asked only when the mobile switch is on. */
export function readWays(otp: boolean | null | undefined, email: boolean | null | undefined, ready: boolean | null | undefined): Partial<WelcomeWays> {
  const ways: Partial<WelcomeWays> = {};
  if (email !== undefined) ways.email = liveAuth.emailWayOn(email);
  if (otp !== undefined) {
    const gate = liveAuth.otpWayOn(otp);
    if (!gate || ready !== undefined) ways.mobile = gate && ready === true;
  }
  return ways;
}

const front = () => AppState.currentState === "active";
const onFront = (f: () => void) => { const sub = AppState.addEventListener("change", (s) => { if (s === "active") f(); }); return () => sub.remove(); };

/** The ways, read live. `live` false: null, and the caller keeps its own. */
export function useLoginWays(live: boolean): Partial<WelcomeWays> | null {
  // otp: undefined = not read yet, null = could not be read (then the last read, then off). A slow network never holds the first screen.
  const [otp, setOtp] = useState<boolean | null | undefined>(undefined);
  const [email, setEmail] = useState<boolean | null | undefined>(undefined);
  const [ready, setReady] = useState<boolean | null | undefined>(undefined);
  useEffect(() => {
    if (!live) return;
    const giveUp = setTimeout(() => setOtp((cur) => (cur === undefined ? null : cur)), 4000);
    const stopOtp = liveAuth.watchSwitch("otp_login_on", setOtp, { front, onFront });
    const stopEmail = liveAuth.watchSwitch("email_login_on", setEmail, { front, onFront });
    return () => { clearTimeout(giveUp); stopOtp(); stopEmail(); };
  }, [live]);
  const gate = live && otp !== undefined && liveAuth.otpWayOn(otp);
  // Story 1959: asked once when the switch is on; a failure inside the first wait is asked once more. Once the welcome shows,
  // a late answer waits for the app to come back to the front, so no button moves while the person looks (rule 23).
  useEffect(() => {
    if (!gate) return;
    let done = false, open = false, tries = 0;
    let late: boolean | null = null;
    const finish = (r: boolean) => { done = true; clearTimeout(giveUp); stop(); setReady(r); };
    const ask = () => {
      tries++;
      void liveAuth.readMobileReady().then((r) => {
        if (done) return;
        if (r === null) { if (!open && tries < 2) ask(); return; }
        if (open) late = r; else finish(r);
      });
    };
    const sub = AppState.addEventListener("change", (s) => { if (done) return; if (s !== "active") ask(); else if (late !== null) finish(late); });
    const stop = () => sub.remove();
    const giveUp = setTimeout(() => { open = true; setReady((cur) => (cur === undefined ? null : cur)); }, 4000);
    ask();
    return () => { done = true; clearTimeout(giveUp); stop(); };
  }, [gate]);
  if (!live) return null;
  return readWays(otp, email, ready);
}
