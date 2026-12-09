// Web's glass behind a sheet (ui.css 1224 to 1244): html:not(.gs-noglass) .ui-sheet-back { backdrop-filter: blur(4px) }.
// The page behind a sheet is blurred 4 px, and the standard half-dim stays on top of it. The owner chose to build it (DEC-26,
// 10 Dec 2026: "build it bro lekin android 12 ke neeche kesa dikhega wo bhi sahi rehna chahiye break na ho").
//
// Where the blur is drawn:
// - iPhone: the system blur, over whatever is behind the sheet.
// - Android 12 and newer (API 31+): the BlurView library blurs the app's root, which the app wraps in <InkBlurRoot>.
// - Android 11 and older: nothing is drawn, so the sheet shows web's own no-glass look (the plain half-dim), exactly what web
//   shows on phones without the blur. The same happens when the app has no <InkBlurRoot> (a test, a preview of one part).
// - Web (the preview): a real backdrop blur of 4 px, as web draws it.
import React, { createContext, useContext, useRef } from "react";
import { PixelRatio, Platform, StyleSheet, View, type ViewStyle } from "react-native";
import { BlurTargetView, BlurView } from "expo-blur";
import { useInk } from "./InkTheme";

type Target = React.RefObject<React.ComponentRef<typeof View> | null>;
const BlurRootContext = createContext<Target | null>(null);

/** Wrap the app's content once, at its root: on Android this is what a sheet's glass blurs. */
export const InkBlurRoot: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<React.ComponentRef<typeof View> | null>(null);
  if (Platform.OS !== "android") return <>{children}</>;
  return (
    <BlurRootContext.Provider value={ref}>
      <BlurTargetView ref={ref} style={{ flex: 1 }}>{children}</BlurTargetView>
    </BlurRootContext.Provider>
  );
};

/** True where this phone draws the glass: iPhone, Android 12 and newer with a blur root, and the web preview. */
export function glassOn(os: string, version: number | string, hasRoot: boolean): boolean {
  if (os === "android") return Number(version) >= 31 && hasRoot;
  return os === "ios" || os === "web";
}

/** The blur radius in device pixels for web's CSS pixels (a CSS pixel is one dp). */
export const glassRadiusPx = (cssPx: number, ratio: number): number => cssPx * ratio;

/** The layer under a sheet's dim. It takes no touches. */
export const InkGlassBack: React.FC<{ style?: ViewStyle }> = ({ style }) => {
  const target = useContext(BlurRootContext);
  const { tokens } = useInk();
  const px = tokens.size.glassBlurBack;   // 4, web's --gs-glass-blur-back
  if (!glassOn(Platform.OS, Platform.Version, !!target)) return null;
  if (Platform.OS === "web") {
    // react-native-web passes backdropFilter through; no tint, as web
    return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backdropFilter: `blur(${px}px)` } as unknown as ViewStyle, style]} />;
  }
  // Android: the radius is intensity / blurReductionFactor, in device pixels; 20 / factor = px x the screen's ratio.
  const intensity = 20;
  return (
    <BlurView pointerEvents="none" style={[StyleSheet.absoluteFill, style]} intensity={intensity} tint="default"
      blurMethod="dimezisBlurViewSdk31Plus" blurTarget={target ?? undefined}
      blurReductionFactor={intensity / glassRadiusPx(px, PixelRatio.get())} />
  );
};

/** What sits behind every sheet: the glass, then web's standard half-dim over it. Put it first in the sheet's back. */
export const InkScrim: React.FC = () => (
  <>
    <InkGlassBack />
    <View pointerEvents="none" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(38, 53, 40, 0.5)" }} />
  </>
);
