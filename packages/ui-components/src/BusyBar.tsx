// The moving line of a working button (CR-0095): web's .ui-busy-bar, look.css 24 and ui.css 1355 to 1359 at b91fcdf.
// 4 tall, yellow, at the button's left and foot; it grows to 90 % in 3 s, fast first. The button cuts its corners.
// InkBusyBar stays as it is: the staff apps draw it.
import React, { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, type ViewStyle } from "react-native";
import { busyFill } from "./InkLanding";
import { useInkMotion } from "./InkMotion";
import { useInk, type InkTokens } from "./InkTheme";

export const busyBarLayout = (tokens: InkTokens): ViewStyle => ({
  position: "absolute", left: 0, right: 0, bottom: 0, height: 4, backgroundColor: tokens.color.warmYellow,
});

/** One run of the line: nothing to 90 % in web's time and curve; calm stands at 90 % at once. */
export function runBusy(fill: Animated.Value, calm: boolean): void {
  const f = busyFill(calm);
  fill.setValue(f.from);
  if (f.duration) Animated.timing(fill, { toValue: f.to, duration: f.duration, easing: Easing.bezier(0.1, 0.7, 0.3, 1), useNativeDriver: true }).start();
}

export const BusyBar: React.FC = () => {
  const { tokens } = useInk();
  const { still } = useInkMotion();
  const fill = useRef(new Animated.Value(busyFill(still).from)).current;
  useEffect(() => {
    if (still) return;
    let gone = false;
    const run = (calm: boolean) => { if (!gone) runBusy(fill, calm); };
    AccessibilityInfo.isReduceMotionEnabled().then(run).catch(() => run(true));
    return () => { gone = true; fill.stopAnimation(); };
  }, [fill, still]);
  return (
    <Animated.View testID="busy-bar" pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[busyBarLayout(tokens), { transformOrigin: "left", transform: [{ scaleX: fill }] }]} />
  );
};
