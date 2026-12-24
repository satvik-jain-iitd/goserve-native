// The joined bar for one to three answers (card P 2.5; CR-0083, CR-0094, CR-0066): web ui/Pair.tsx 6 to 31 and look.css
// 5 to 25 at b91fcdf. Back or stop is on the left, forward on the right and filled.
import React from "react";
import { Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { LETTER_CAP } from "./Ask";
import { BusyBar } from "./BusyBar";
import { Icon, type IconName } from "./Icons";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

export type Part = {
  icon?: IconName;
  /** A picture in the icon's place (GoogleMark). */
  mark?: React.ReactNode;
  /** null: the icon alone; `say` is then the part's name. */
  word: string | null;
  say?: string;
  kind?: "main" | "warn" | "takes" | "danger";
  busy?: boolean;
  off?: boolean;
  onPress?: () => void;
  expanded?: boolean;
  testID?: string;
};

export function pairLayout(tokens: InkTokens, { quiet }: { quiet?: boolean } = {}) {
  const { color, size } = tokens;
  const bar: ViewStyle = { flexDirection: "row", alignSelf: "stretch", height: quiet ? 52 : 56, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, overflow: "hidden" };
  const part: ViewStyle = { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 4 };
  // The line between two parts is the right part's own left edge, never a view of its own.
  const after: ViewStyle = { borderLeftWidth: 1, borderColor: color.mdOutline };
  const words: TextStyle = { ...inkType("body", quiet ? 600 : 700, 16, 20), color: color.quiet };
  const faded: ViewStyle = { flexDirection: "row", alignItems: "center", gap: 10, opacity: 0.45 };
  return { bar, part, after, words, faded, pressed: { opacity: 0.86 } as ViewStyle };
}

/** A part's ground and its words' colour. `rests`: another part of the bar is working. */
export function partLook(tokens: InkTokens, { kind, off, busy, rests }: Pick<Part, "kind" | "off" | "busy"> & { rests?: boolean }): { ground: string | undefined; words: string } {
  const { color, theme } = tokens;
  const night = theme === "night";
  let ground: string | undefined, words = color.quiet;
  if (kind === "main" && !off) { ground = color.mdPrimary; words = color.mdOnPrimary; }
  if (kind === "warn" || kind === "takes") words = color.mdError;
  if (kind === "danger" || (kind === "takes" && night)) { ground = color.mdErrorFill; words = "#ffffff"; }
  if (busy && night && kind !== "danger") { ground = color.busy; words = "#ffffff"; }   // look.css 25
  return { ground, words: rests ? color.rest : words };
}

export const PairPart: React.FC<Part & { first?: boolean; quiet?: boolean; rests?: boolean }> = ({ icon, mark, word, say, kind, off, busy, rests, onPress, expanded, testID, first, quiet }) => {
  const { tokens } = useInk();
  const s = pairLayout(tokens, { quiet });
  const look = partLook(tokens, { kind, off, busy, rests });
  const inside = (
    <>
      {mark ?? (icon ? <Icon name={icon} size={word === null ? 28 : 22} color={look.words} /> : null)}
      {word !== null ? <Text style={[s.words, { color: look.words }]} numberOfLines={1} maxFontSizeMultiplier={LETTER_CAP}>{word}</Text> : null}
    </>
  );
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={say ?? word ?? undefined}
      accessibilityState={{ disabled: !!(off || rests), busy: !!busy, expanded }}
      aria-busy={busy || undefined}
      aria-expanded={expanded}
      disabled={off || rests}
      onPress={() => { if (!off && !busy && !rests) onPress?.(); }}
      style={({ pressed }) => [s.part, first ? null : s.after, look.ground ? { backgroundColor: look.ground } : null, pressed && !off && !rests ? s.pressed : null]}
    >
      {off ? <View style={s.faded}>{inside}</View> : inside}
      {busy ? <BusyBar /> : null}
    </Pressable>
  );
};

export const Pair: React.FC<{ parts: Part[]; label?: string; quiet?: boolean; style?: ViewStyle; testID?: string }> = ({ parts, label, quiet, style, testID }) => {
  const s = pairLayout(useInk().tokens, { quiet });
  const working = parts.some((p) => p.busy);
  return (
    <View testID={testID} style={[s.bar, style]} role="group" aria-label={label}>
      {parts.map((p, i) => <PairPart key={p.testID ?? p.say ?? p.word ?? i} {...p} first={i === 0} quiet={quiet} rests={working && !p.busy} />)}
    </View>
  );
};
