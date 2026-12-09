// One switch for motion, for every app on Android and iPhone. When "still" is on, a screen starts in the state its
// motions end in. Two uses: the phone asks for less motion (web: prefers-reduced-motion), and parity pictures, where
// web is also photographed after its motions have ended. Part of foundation F5 (docs/parity).
import React, { createContext, useContext, useMemo } from "react";

export interface InkMotion {
  /** True: draw the end state at once, with no motion. */
  still: boolean;
}

const MotionContext = createContext<InkMotion>({ still: false });

export const InkMotionProvider: React.FC<{ still?: boolean; children?: React.ReactNode }> = ({ still = false, children }) => {
  const value = useMemo(() => ({ still }), [still]);
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
};

/** Whether motion is switched off for this screen. Outside a provider, motion is on. */
export const useInkMotion = (): InkMotion => useContext(MotionContext);
