// The main button in all its states (card P 2.4; CR-0079, CR-0094, CR-0095): web ui/Pair.tsx 34 to 41, ui.css 10 to 14,
// 547, 948 to 950, 1216 and look.css 25, 58, 63 at b91fcdf. One full-width button, 56 tall, that keeps its size and words.
import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, Text, type TextStyle, type ViewStyle } from "react-native";
import { LETTER_CAP } from "./Ask";
import { BusyBar } from "./BusyBar";
import { Icon, type IconName } from "./Icons";
import { inkType } from "./InkLanding";
import { useInkMotion } from "./InkMotion";
import { useInk, type InkTokens } from "./InkTheme";

export type GoKind = "ghost" | "danger";

export function goLayout(tokens: InkTokens, { busy, off, kind, inAsk }: { busy?: boolean; off?: boolean; kind?: GoKind; inAsk?: boolean } = {}) {
  const { color, size, theme } = tokens;
  const night = theme === "night";
  let ground = color.mdPrimary, words = color.mdOnPrimary;
  let edge: ViewStyle = {};
  if (kind === "danger") { ground = color.mdErrorFill; words = "#ffffff"; }
  if (kind === "ghost") { ground = "transparent"; words = color.quiet; edge = { borderWidth: 1, borderColor: color.mdOutline }; }
  if (busy && night && kind !== "danger") { ground = color.busy; words = "#ffffff"; }   // look.css 25
  if (off && kind !== "danger") {
    ground = color.disabledBg;
    words = night ? "rgba(255, 255, 255, 0.7)" : color.disabledText;   // look.css 63
    edge = night ? { boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color: color.gray, inset: true }] } : {};   // ui.css 950
  }
  const button: ViewStyle = {
    flexDirection: "row", alignItems: "center", justifyContent: "center", alignSelf: "stretch", height: 56, overflow: "hidden",
    paddingHorizontal: 20, gap: inAsk ? 17 : 8, borderRadius: size.radiusS, backgroundColor: ground, ...edge,
    ...(off && kind === "danger" ? { opacity: 0.5 } : null),   // web keeps a sleeping walnut button walnut, at half (ui.css 547)
  };
  const label: TextStyle = { ...inkType("body", 600, 18, 20), color: words, textAlign: "center", flexShrink: 1 };
  return { button, label, pressed: { transform: [{ scale: 0.97 }] } as ViewStyle };
}

/** The phone's "less motion" switch: then a press does not shrink (web ui.css 1216). */
const useLessMotion = (): boolean => {
  const { still } = useInkMotion();
  const [reduce, setReduce] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {}); }, []);
  return still || reduce;
};

export const Go: React.FC<{
  children: string;
  busy?: boolean;
  off?: boolean;
  icon?: IconName;
  /** A picture in the icon's place (GoogleMark). */
  mark?: React.ReactNode;
  kind?: GoKind;
  /** On a question page: 17 between the icon and the words. */
  inAsk?: boolean;
  onPress?: () => void;
  /** The screen reader's words when they differ. */
  say?: string;
  testID?: string;
}> = ({ children, busy, off, icon, mark, kind, inAsk, onPress, say, testID }) => {
  const { tokens } = useInk();
  const calm = useLessMotion();
  const s = goLayout(tokens, { busy, off, kind, inAsk });
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={say ?? children}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      aria-busy={busy || undefined}
      disabled={off}
      onPress={() => { if (!busy && !off) onPress?.(); }}
      style={({ pressed }) => [s.button, pressed && !off && !calm ? s.pressed : null]}
    >
      {mark ?? (icon ? <Icon name={icon} color={s.label.color as string} /> : null)}
      <Text style={s.label} maxFontSizeMultiplier={LETTER_CAP}>{children}</Text>
      {busy ? <BusyBar /> : null}
    </Pressable>
  );
};
