// A5-S15: "How was it?" under the slip of a delivered order. Port of web origin/main d7bd1305 app/src/screens/RateCard.tsx
// (story 1680, frames fbv1 1 and 2, 7 Dec 2026; QA's pick for native, 12 Dec): Food and Rider, five stars each, the same
// words and order. The head's right keeps a fixed place for one short word, so nothing moves. A view only: the taps and
// saves are A5-S26 (rateRow.ts), the read is A5-S27, and the tag row comes in as children.
import React from "react";
import { Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { inkType, useInk, type InkTokens } from "@goserve/ui-components";
import { rateHead, type RateRowState } from "./rateRow";

type Field = "food" | "rider";
const NAMES: Record<Field, string> = { food: "Food", rider: "Rider" };
const STAR = "M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z";   // web's own path

/** Web's numbers (ui.css 1309 to 1321): the card, a 44 head, 52 rows with a line above, 40 x 44 stars, the error line. */
export const rateLayout = ({ color, size }: InkTokens) =>
  ({
    card: { backgroundColor: color.mdSurface, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS },
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: size.tap, paddingHorizontal: size.space4 },
    h2: { ...inkType("body", 700, 16, 23.2), color: color.mdOnSurface },
    ok: { minWidth: 77, textAlign: "right", ...inkType("body", 600, 14, 20.3), color: color.deepGreen },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 52, paddingLeft: size.space4, paddingRight: 6, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant },
    rowName: { ...inkType("body", 700, 16, 23.2), color: color.mdOnSurface },
    stars: { flexDirection: "row" },
    star: { width: 40, height: size.tap, paddingVertical: 9, paddingHorizontal: 7 },
    error: { paddingHorizontal: size.space4, paddingBottom: 12, ...inkType("body", 400, 14, 20.3), color: color.mdError },
  }) as const;

export type RateCardProps = {
  hasRider: boolean;
  rows: Partial<Record<Field, RateRowState>>;
  loadFailed: boolean;
  /** A5-S27: the last tag save failed (the old tags are back): the head says Not saved. */
  tagFailed?: boolean;
  onTap(field: Field, score: number): void;
  children?: React.ReactNode;
};

export function RateCard({ hasRider, rows, loadFailed, tagFailed = false, onTap, children }: RateCardProps) {
  const { tokens } = useInk();
  const s = rateLayout(tokens);
  const head = tagFailed ? "Not saved" : rateHead(Object.values(rows), loadFailed);
  const fields: Field[] = hasRider ? ["food", "rider"] : ["food"];
  return (
    <View style={s.card as ViewStyle} accessibilityLabel="How was it?" testID="rate-card">
      <View style={s.head as ViewStyle}>
        <Text accessibilityRole="header" style={s.h2 as TextStyle}>How was it?</Text>
        <Text accessibilityLiveRegion="polite" style={s.ok as TextStyle}>{head === "Saved" ? "Saved ✓" : head}</Text>
      </View>
      {fields.map((f) => {
        const shown = rows[f]?.shown ?? null;
        return (
          <View key={f} style={s.row as ViewStyle} accessibilityLabel={NAMES[f]}>
            <Text style={s.rowName as TextStyle}>{NAMES[f]}</Text>
            <View style={s.stars as ViewStyle}>
              {[1, 2, 3, 4, 5].map((n) => {
                const on = shown !== null && n <= shown;
                return (
                  <Pressable key={n} style={({ pressed }) => [s.star as ViewStyle, pressed && { transform: [{ scale: 0.92 }] }]} accessibilityRole="button"
                    accessibilityLabel={`${n} of 5`} accessibilityState={{ selected: on }} aria-selected={on} onPress={() => onTap(f, n)} testID={`rate-${f}-${n}`}>
                    <Svg width="100%" height="100%" viewBox="0 0 24 24"><Path d={STAR} fill={on ? tokens.color.deepGreen : "none"} stroke={tokens.color.deepGreen} strokeWidth={1.6} strokeLinejoin="round" /></Svg>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
      {children}
      {Object.values(rows).some((r) => r?.failed) && <Text accessibilityRole="alert" style={s.error as TextStyle}>Could not save. Tap a star again.</Text>}
    </View>
  );
}
