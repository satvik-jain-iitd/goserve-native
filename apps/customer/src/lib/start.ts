// Web 4142eb3b lib/start.ts, design review SCREEN-001 (owner, 9 Dec 2026), card CR-0005: how the customer app opens.
// The GoServe name shows at once (the phone's splash is the same page colour), stays while the sign-in check runs and at
// least 0.5 s, then fades out over the next screen in 0.25 s. Reduce motion: it goes with no fade. Try again shows it again.
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing } from "react-native";

export const START_MIN_MS = 500;   // the name never flashes
export const START_OUT_MS = 250;   // it fades out while the next screen is already drawn under it
export const STALL_MS = 4000;      // CR-0001: no answer for this long: two lines and Try again under the name

/** How long the name still has to stay, in ms. */
export const startStaysFor = (nowMs: number, shownAtMs: number): number => Math.max(0, shownAtMs + START_MIN_MS - nowMs);

export type Start = { show: boolean; opacity: Animated.Value; stalled: boolean };
/** The start screen of one open. busy: the first checks still run. tries: goes up with each Try again. still: picture builds. */
export function useStart(busy: boolean, tries: number, still: boolean): Start {
  const t0 = useRef(Date.now());
  const opacity = useRef(new Animated.Value(1)).current;
  const [phase, setPhase] = useState<"show" | "out" | "gone">(still ? "gone" : "show");
  const first = useRef(true);
  useEffect(() => {   // Try again: the checks start afresh, so does the name
    if (first.current) { first.current = false; return; }
    if (still) return;
    t0.current = Date.now(); opacity.setValue(1); setPhase("show");
  }, [tries]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (busy || phase !== "show") return;
    const id = setTimeout(() => setPhase("out"), startStaysFor(Date.now(), t0.current));
    return () => clearTimeout(id);
  }, [busy, phase]);
  useEffect(() => {
    if (phase !== "out") return;
    let gone = false;
    const leave = () => { if (!gone) setPhase("gone"); };
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce) => {
      if (gone) return;
      if (reduce) return leave();
      Animated.timing(opacity, { toValue: 0, duration: START_OUT_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(leave);
    });
    return () => { gone = true; };
  }, [phase, opacity]);
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    setStalled(false);
    if (!busy || phase !== "show") return;
    const id = setTimeout(() => setStalled(true), STALL_MS);
    return () => clearTimeout(id);
  }, [busy, phase, tries]);
  return { show: phase !== "gone", opacity, stalled: stalled && busy && phase === "show" };
}
