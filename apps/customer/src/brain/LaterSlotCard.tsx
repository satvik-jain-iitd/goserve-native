// 7-S16: the later-slot card at checkout. QA's pick (12 Dec): one line and one outline button. The customer sees minutes
// or hours, never a clock time (owner rule 30). It is an offer only: it never blocks Place order, which stays the main
// button (that is "order now"). The slot comes from nudgeWatch (7-S15) in show mode.
import React from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkSmallButton, inkType, useInk, type InkTokens } from "@goserve/ui-components";
import type { IsoTime, NudgeSlot } from "@goserve/brain";

/** Minutes until the slot starts: "about 40 minutes" up to an hour and a half (to 5 minutes, at least 5), else "about 2 hours". */
export function laterLine(slot: NudgeSlot, now: IsoTime): string {
  const min = (Date.parse(slot.from) - Date.parse(now)) / 60_000;
  const h = Math.round(min / 60);
  const wait = min < 45 ? `${Math.max(5, Math.round(min / 5) * 5)} minutes` : min < 90 ? "1 hour" : `${h} hours`;
  return `The kitchen is busy right now. Get it freshly made in about ${wait}.`;
}

export const laterLayout = ({ color, size }: InkTokens) =>
  ({
    card: { marginTop: 12, marginHorizontal: size.gutter, paddingVertical: 12, paddingHorizontal: 16, gap: 12, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.mdSurface },
    line: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
  }) as const;

export function LaterSlotCard({ slot, now, onLater, testID = "later-slot" }: { slot: NudgeSlot; now: IsoTime; onLater(): void; testID?: string }) {
  const { tokens } = useInk();
  const s = laterLayout(tokens);
  return (
    <View style={s.card as ViewStyle} testID={testID}>
      <Text style={s.line as TextStyle}>{laterLine(slot, now)}</Text>
      <InkSmallButton label="Get it later" ghost onPress={onLater} testID={`${testID}-later`} />
    </View>
  );
}
