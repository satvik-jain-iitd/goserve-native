// 1-S20: tomorrow's busy hours on the kitchen Today tab. The owner picked frame A on 12 Dec
// (review board "AI 1-S20 · Tomorrow's busy hours on the kitchen Today tab · A picked"; drawn by
// docs/parity/scripts/preview/wrappers/frames1S20.tsx, component A). Same styles as the rest of Today.
import React from "react";
import { View, Text } from "react-native";
import { useInk } from "@goserve/ui-components";
import type { ForecastChose, SlotKey } from "@goserve/brain";
import { kitchenLayout } from "../screens/KitchenScreen";

/** One row of the strip: "1 pm" on the left, "about 21" over "18 to 26" on the right. */
export type ForecastRow = { hour: string; about: string; range: string };

const round = (x: number) => Math.floor(x + 0.5);   // the same rounding as forecastSentence (1-S17)
const clock = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "am" : "pm"}`;

/** Only hours with an average become rows (an hour with too few days has no "about N" to show), earliest first. */
export function forecastRowsOf(guesses: readonly { slot: SlotKey; chose: ForecastChose }[]): ForecastRow[] {
  return [...guesses]
    .sort((a, b) => a.slot.localeCompare(b.slot))
    .flatMap(({ slot, chose }) => ("mid" in chose
      ? [{ hour: clock(Number(slot.slice(11, 13))), about: `about ${round(chose.mid)}`, range: `${round(chose.lo)} to ${round(chose.hi)}` }]
      : []));
}

/** null or no rows: one row says "No forecast yet." */
export const ForecastStrip: React.FC<{ rows: readonly ForecastRow[] | null }> = ({ rows }) => {
  const { tokens } = useInk();
  const s = kitchenLayout(tokens);
  return (
    <View style={s.group}>
      <Text style={s.h2}>Tomorrow's busy hours</Text>
      {!rows || rows.length === 0 ? (
        <View style={s.row}><Text style={s.rowText}>No forecast yet.</Text></View>
      ) : rows.map((r) => (
        <View key={r.hour} style={s.row}>
          <Text style={s.rowLabel}>{r.hour}</Text>
          <View style={{ alignItems: "flex-end", paddingVertical: 8 }}>
            <Text style={s.rowText}>{r.about}</Text>
            <Text style={s.rowSub}>{r.range}</Text>
          </View>
        </View>
      ))}
    </View>
  );
};
