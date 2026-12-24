// The question page's frame (CR-0079), web ui/Ask.tsx and look.css 28 to 37, 94 to 100 at b91fcdf: the title on the coloured
// top, a photo of the food on it, the answer under it at the thumb. Nothing jumps between two steps. The keyboard is P-17.
import React from "react";
import { Pressable, Text, View, useWindowDimensions, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

/** The most the phone's letter size may grow a screen's words; every locked part caps its own. */
export const LETTER_CAP = 1.3;
/** Web's short page (look.css 94): 699 high or less. */
export const shortPage = (height: number): boolean => height <= 699;
/** The coloured top under a title on the question pages: at least 128, and as far as the photo's upper edge. */
export const topHeight = (titleTop: number, wordsHeight: number): number => Math.max(128, titleTop + wordsHeight + 14);

/** The ground of a coloured top and its two lower corners, for any screen that has one. */
export const topLook = (tokens: InkTokens, round = true): ViewStyle => ({
  backgroundColor: tokens.color.top,
  borderBottomLeftRadius: round ? tokens.size.radiusL : 0, borderBottomRightRadius: round ? tokens.size.radiusL : 0,
});
/** A coloured top behind words: it grows with its box, and is never lower than `min`. */
export const topGrow = (tokens: InkTokens, { min = 128 }: { min?: number } = {}): ViewStyle => ({
  ...topLook(tokens), position: "absolute", left: 0, right: 0, top: 0, bottom: 0, minHeight: min,
});

export function askLayout(tokens: InkTokens, { height, top, bottom }: { height: number; top: number; bottom: number }) {
  const gutter = tokens.size.gutter;
  const page: ViewStyle = { flex: 1, backgroundColor: tokens.color.mdBackground };
  // The welcome's top is 40 + 32.7 % of the page (look.css 37): the page's own child, so no measuring is needed.
  const welcomeTop: ViewStyle = { ...topLook(tokens), position: "absolute", left: 0, right: 0, top: 0, bottom: "67.3%", marginBottom: -40 };
  const head: ViewStyle = { paddingTop: Math.max(shortPage(height) ? 34 : 44, top + 8), paddingHorizontal: gutter, paddingBottom: 14, marginBottom: -14 };
  const title: TextStyle = { ...inkType("display", 800, 24, 28), color: "#ffffff", letterSpacing: -0.48 };   // look.css 32
  const subBox: ViewStyle = { marginTop: 4, minHeight: 19 };
  const sub: TextStyle = { ...inkType("body", 400, 14, 19), color: "rgba(255, 255, 255, 0.9)" };   // look.css 33
  // The link's box is real (48 tall) and takes its height back, so the line still counts 19.
  const subRow: ViewStyle = { flexDirection: "row", alignItems: "center", height: 48, marginVertical: -14.5 };
  const link: ViewStyle = { height: 48, justifyContent: "center", paddingHorizontal: 4, marginLeft: 10 };
  const linkWord: TextStyle = { ...inkType("body", 700, 14, 19), color: tokens.color.warmYellow };   // look.css 34
  const body: ViewStyle = { flex: 1, paddingHorizontal: gutter, paddingBottom: Math.max(20, bottom) };
  return { page, welcomeTop, head, top: topGrow(tokens), title, subBox, sub, subRow, link, linkWord, body };
}

export type SubLink = { word: string; say?: string; onPress: () => void; testID?: string };
type Look = ReturnType<typeof askLayout>;

/** The link after the last line of the sub line. */
export const AskSubLink: React.FC<SubLink & { l: Look }> = ({ word, say, onPress, testID, l }) => (
  <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={say ?? word} onPress={onPress} style={l.link}>
    <Text style={l.linkWord} maxFontSizeMultiplier={LETTER_CAP}>{word}</Text>
  </Pressable>
);

/** White status bar icons, for any page with a coloured top (Day and Night). */
export const TopStatusBar: React.FC = () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { StatusBar } = require("expo-status-bar") as typeof import("expo-status-bar");
  return <StatusBar style="light" />;
};

export const Ask: React.FC<{
  title: string;
  /** Each string is one line. */
  sub?: string | string[];
  subLink?: SubLink;
  /** A FoodPhoto or a Reel: it takes all the room that is left. */
  photo: React.ReactNode;
  children?: React.ReactNode;
  /** The page's name for the screen reader. */
  label?: string;
  look?: "welcome";
  busy?: boolean;
  testID?: string;
}> = ({ title, sub, subLink, photo, children, label, look, busy, testID }) => {
  const { tokens } = useInk();
  const { height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const l = askLayout(tokens, { height, top, bottom });
  const lines = sub === undefined ? [""] : ([] as string[]).concat(sub);
  const line = (words: string, key?: number) => <Text key={key} style={l.sub} maxFontSizeMultiplier={LETTER_CAP}>{words}</Text>;
  return (
    <View testID={testID} style={l.page} aria-label={label} aria-busy={busy}>
      <TopStatusBar />
      {look === "welcome" ? <View testID="ask-top" style={l.welcomeTop} aria-hidden importantForAccessibility="no-hide-descendants" /> : null}
      <View style={l.head}>
        {look === "welcome" ? null : <View testID="ask-top" style={l.top} aria-hidden importantForAccessibility="no-hide-descendants" />}
        <Text style={l.title} accessibilityRole="header" textBreakStrategy="balanced" maxFontSizeMultiplier={LETTER_CAP}>{title}</Text>
        <View testID="ask-sub" style={l.subBox}>
          {lines.slice(0, -1).map(line)}
          {subLink ? (
            <View style={l.subRow}>
              {line(lines[lines.length - 1])}
              <AskSubLink {...subLink} l={l} />
            </View>
          ) : line(lines[lines.length - 1])}
        </View>
      </View>
      <View style={l.body}>
        {photo}
        <View>{children}</View>
      </View>
    </View>
  );
};

export default Ask;
