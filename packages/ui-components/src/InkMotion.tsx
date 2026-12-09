// One switch for motion, for every app on Android and iPhone. When "still" is on, a screen starts in the state its
// motions end in. Two uses: the phone asks for less motion (web: prefers-reduced-motion), and parity pictures, where
// web is also photographed after its motions have ended. Part of foundation F5 (docs/parity).
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing } from "react-native";

export interface InkMotion {
  /** True: draw the end state at once, with no motion. */
  still: boolean;
}

const MotionContext = createContext<InkMotion>({ still: false });

export const InkMotionProvider: React.FC<{ still?: boolean; children?: React.ReactNode }> = ({ still = false, children }) => {
  const value = useMemo(() => ({ still }), [still]);
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
};

/**
 * Parity mode (foundation F5, part 1): a build made with EXPO_PUBLIC_PARITY=1 (only the Android picture rig makes one)
 * draws every screen in the state its motions end in, as web's pictures are taken. A shipped build never sets it.
 */
export const PARITY_STILL: boolean = process.env.EXPO_PUBLIC_PARITY === "1";

/** Whether motion is switched off for this screen. Outside a provider, motion is on. */
export const useInkMotion = (): InkMotion => useContext(MotionContext);

/**
 * Web's "the ask waits for the screen's motion" (story 1524, .ui-await and .ui-arrive): a screen's buttons keep their place
 * and are not there until `land()` is called; then they fade in over 250 ms (ease-out). With motion off (still, or the
 * phone's own setting) they are simply there. Use `opacity` on the buttons' wrapper and `landed` for their waiting state.
 */
export const useInkArrive = () => {
  const { still } = useInkMotion();
  const opacity = useRef(new Animated.Value(still ? 1 : 0)).current;
  const [landed, setLanded] = useState(still);
  const land = useCallback(() => {
    setLanded(true);
    if (still) { opacity.setValue(1); return; }
    const fade = () => Animated.timing(opacity, { toValue: 1, duration: 250, easing: Easing.bezier(0, 0, 0.58, 1), useNativeDriver: true }).start();
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => (reduce ? opacity.setValue(1) : fade())).catch(() => opacity.setValue(1));
  }, [opacity, still]);
  return { landed, opacity, land };
};

