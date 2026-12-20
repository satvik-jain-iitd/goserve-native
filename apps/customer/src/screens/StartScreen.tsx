// Web 4142eb3b, design review SCREEN-001 (owner, 9 Dec 2026), card CR-0005: the customer app opens with the GoServe name on
// the page colour, never the pin and ring (the ring is for waits inside the app). It covers the sign-in check, then fades out
// over the next screen (lib/start.ts). No thali intro (owner D1, 20 Dec): the welcome fades its own name in once.
import React from "react";
import { Animated, StyleSheet, View } from "react-native";
import { InkLogo, useInk, usePageSize } from "@goserve/ui-components";

/** Web ui.css .ui-start > .ui-lockup: min(62%, 300px) wide, the name's 7 to 1 box. */
export const startLayout = (width: number) => {
  const w = Math.min((width > 0 ? width : 412) * 0.62, 300);
  return { name: { width: w, height: w / 7 } };
};

export interface StartScreenProps {
  /** The overlay's opacity while it fades out; 1 when not given. */
  opacity?: Animated.Value;
  /** CR-0001: what shows under the name when the start is stuck. */
  children?: React.ReactNode;
}

export const StartScreen: React.FC<StartScreenProps> = ({ opacity, children }) => {
  const { tokens } = useInk();
  const { width } = usePageSize();
  const l = startLayout(width);
  return (
    <Animated.View testID="start-screen" accessibilityLabel="Loading" accessibilityLiveRegion="polite" style={[StyleSheet.absoluteFill, styles.page, { backgroundColor: tokens.color.mdBackground }, opacity && { opacity }]}>
      <InkLogo style={l.name} />
      {children ? <View style={[styles.more, { top: "50%", marginTop: l.name.height / 2 + 28 }]}>{children}</View> : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  page: { alignItems: "center", justifyContent: "center", zIndex: 5 },
  // web .ui-start-more: under the name, 28 below its half; 20 apart, 28 from the sides, centred
  more: { position: "absolute", left: 0, right: 0, alignItems: "center", gap: 20, paddingHorizontal: 28 },
});
