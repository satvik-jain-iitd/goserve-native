// Which ways beside Google the welcome shows (web App.tsx 148-190 at 62d2cf4): the admin's two switches (settings rows
// otp_login_on and email_login_on), and for the mobile way a code that can reach a number at all (story 1959).
// Live only: with the sample data the caller's own value stands (web's default: Google alone).
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { liveAuth } from "@goserve/api-client";
import type { WelcomeWays } from "../screens/WelcomeScreen";

const front = () => AppState.currentState === "active";
const onFront = (f: () => void) => { const sub = AppState.addEventListener("change", (s) => { if (s === "active") f(); }); return () => sub.remove(); };

/** The ways, read live. `live` false: null, and the caller keeps its own. */
export function useLoginWays(live: boolean): WelcomeWays | null {
  // otp: undefined = not read yet, null = could not be read (then the last read, then off). A slow network never holds the first screen.
  const [otp, setOtp] = useState<boolean | null | undefined>(undefined);
  const [email, setEmail] = useState<boolean | null>(null);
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
  return { email: liveAuth.emailWayOn(email), mobile: gate && ready === true };
}
