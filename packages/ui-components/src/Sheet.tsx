// The sheet's look, drawn in place (card P 2.10): web ui.css 95 to 98 and look.css 198 to 203, 355, 361 at b91fcdf.
// The window around it (the phone's Back, a tap on the dim, the rise) is P-19.
import React from "react";
import { ScrollView, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LETTER_CAP } from "./Ask";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

/** The ground and the upper corners, for a panel that is part of its page. */
export const sheetLook = ({ color, size, theme }: InkTokens): ViewStyle => ({
  backgroundColor: theme === "night" ? color.raised : color.mdSurface,
  borderTopLeftRadius: size.radiusL, borderTopRightRadius: size.radiusL,
});

export function sheetFrameLayout(tokens: InkTokens, { bottom, flush }: { bottom: number; flush?: boolean }) {
  const { color, size, theme } = tokens;
  const dim: ViewStyle = { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: theme === "night" ? "rgba(8, 14, 28, 0.62)" : "rgba(38, 53, 40, 0.5)" };   // look.css 200
  const sheet: ViewStyle = { ...sheetLook(tokens), position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "90%", overflow: flush ? "hidden" : "visible" };
  const inner: ViewStyle = flush ? {} : { paddingTop: 26, paddingHorizontal: size.gutter, paddingBottom: Math.max(20, bottom) };
  const title: TextStyle = { ...inkType("display", 800, 24, 28), letterSpacing: -0.48, color: color.mdOnBackground };
  const head: ViewStyle = { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16 };   // under: the filter gives 6 (look.css 355)
  // The note's 16 above and 15 / 21.8 are from drawing zp-017b-d, not look.css 203.
  const note: ViewStyle = { marginTop: 16, paddingVertical: 10, paddingHorizontal: 14, borderRadius: size.radiusS, backgroundColor: color.warmYellow };
  const noteWords: TextStyle = { ...inkType("body", 600, 15, 21.8), color: "#263528" };   // dark in Day and in Night
  return { dim, sheet, inner, title, head, note, noteWords, bar: { marginTop: 20 } as ViewStyle };
}

const useSheet = (flush?: boolean) => sheetFrameLayout(useInk().tokens, { bottom: useSafeAreaInsets().bottom, flush });

export const SheetFrame: React.FC<{ label: string; flush?: boolean; children?: React.ReactNode; testID?: string }> = ({ label, flush, children, testID }) => {
  const s = useSheet(flush);
  return (
    <>
      <View style={s.dim} />
      <View testID={testID} style={s.sheet} accessibilityViewIsModal aria-label={label}>
        <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.inner}>{children}</ScrollView>
      </View>
    </>
  );
};

export const SheetTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Text style={useSheet().title} accessibilityRole="header" maxFontSizeMultiplier={LETTER_CAP}>{children}</Text>
);

/** A title with something at its right, on the same line. */
export const SheetHead: React.FC<{ title: string; right?: React.ReactNode; under?: number }> = ({ title, right, under }) => (
  <View style={[useSheet().head, under === undefined ? null : { marginBottom: under }]}>
    <SheetTitle>{title}</SheetTitle>
    {right}
  </View>
);

export const SheetBar: React.FC<{ children: React.ReactNode }> = ({ children }) => <View style={useSheet().bar}>{children}</View>;

export const YellowNote: React.FC<{ children: React.ReactNode; above?: number }> = ({ children, above }) => {
  const s = useSheet();
  return (
    <View style={[s.note, above === undefined ? null : { marginTop: above }]} accessibilityLiveRegion="polite">
      <Text style={s.noteWords} maxFontSizeMultiplier={LETTER_CAP}>{children}</Text>
    </View>
  );
};
