// The small pieces of a question page's answer (card P 2.11, CR-0149): web OtpSheet and look.css 46 to 55, 72, 73 at b91fcdf.
import React from "react";
import { Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { LETTER_CAP } from "./Ask";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

export function answerLayout(tokens: InkTokens) {
  const line: TextStyle = { ...inkType("body", 600, 15, 20), color: tokens.color.mdOnBackground, textAlign: "center", marginVertical: 10 };
  const small: TextStyle = { ...inkType("body", 400, 13, 18), color: tokens.color.textMuted };
  const smallRow: ViewStyle = { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", marginBottom: 14 };
  // The link's touch is a real 48 and takes its height back, so the line still counts 18.
  const link: ViewStyle = { height: 48, justifyContent: "center", marginVertical: -15 };
  const linkWord: TextStyle = { ...small, color: tokens.color.mdOnBackground, textDecorationLine: "underline" };
  const zone: ViewStyle = { height: 52, marginVertical: 14, justifyContent: "center", alignItems: "center" };
  return {
    line, wrong: { color: tokens.color.mdError }, first: { marginTop: 0 }, news: { marginTop: 0, marginBottom: 8 },
    small, smallRow, link, linkWord, gap: { height: 14 } as ViewStyle, wide: { height: 24 } as ViewStyle, zone, afterLine: { marginTop: 0 }, room: { height: 56 } as ViewStyle,
  };
}

/** The line above the button. `wrong` is for what was typed wrong; `news` and `polite` are no error, so no alert. */
export const AskLine: React.FC<{ children?: React.ReactNode; wrong?: boolean; first?: boolean; news?: boolean; polite?: boolean; testID?: string }> = ({ children, wrong, first, news, polite, testID }) => {
  const s = answerLayout(useInk().tokens);
  if (!children) return null;
  const calm = news || polite;
  return (
    <Text testID={testID} style={[s.line, wrong ? s.wrong : null, first ? s.first : null, news ? s.news : null]}
      accessibilityRole={calm ? undefined : "alert"} accessibilityLiveRegion={calm ? "polite" : "assertive"} maxFontSizeMultiplier={LETTER_CAP}>{children}</Text>
  );
};

export type SmallPart = string | { word: string; onPress: () => void };

export const AskSmall: React.FC<{ parts: SmallPart[]; testID?: string }> = ({ parts, testID }) => {
  const s = answerLayout(useInk().tokens);
  return (
    <View testID={testID} style={s.smallRow}>
      {parts.map((part, i) => typeof part === "string" ? (
        <Text key={i} style={s.small} maxFontSizeMultiplier={LETTER_CAP}>{part}</Text>
      ) : (
        <Pressable key={i} accessibilityRole="link" accessibilityLabel={part.word} onPress={part.onPress} style={s.link}>
          <Text style={s.linkWord} maxFontSizeMultiplier={LETTER_CAP}>{part.word}</Text>
        </Pressable>
      ))}
    </View>
  );
};

export const AskGap: React.FC<{ wide?: boolean }> = ({ wide }) => {
  const s = answerLayout(useInk().tokens);
  return <View style={wide ? s.wide : s.gap} />;
};

/** The place of the wait line or the quiet bar, so the button never moves. */
export const AskZone: React.FC<{ children?: React.ReactNode; afterLine?: boolean; testID?: string }> = ({ children, afterLine, testID }) => {
  const s = answerLayout(useInk().tokens);
  return <View testID={testID} style={[s.zone, afterLine ? s.afterLine : null]}>{children}</View>;
};

/** The place of a button that is not there yet. */
export const AskRoom: React.FC = () => <View style={answerLayout(useInk().tokens).room} />;
