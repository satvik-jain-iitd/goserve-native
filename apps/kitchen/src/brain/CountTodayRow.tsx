// 6-S24: the count row on Today. QA's pick (owner delegated, 12 Dec): one row "Count today's leftovers ›" at the end of
// Today, like Send feedback, with the state under the words. It opens the count sheet (6-S23). No table (null): no row.
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useInk } from "@goserve/ui-components";
import { wasteLatestLines, type WasteLine } from "@goserve/brain";
import { kitchenLayout } from "../screens/KitchenScreen";
import { istClock } from "./cookPlanRows";

export interface CountTodayRowProps { last: WasteLine[] | null; onCount(): void }

/** "Counted at 22:10 · 9 dishes": the time of the newest save, and the dishes counted today. */
function countedLine(last: WasteLine[]): string {
  const dishes = wasteLatestLines(last).length;
  const newest = last.map((l) => l.savedAt ?? "").sort().pop();
  return `Counted${newest ? ` at ${istClock(newest)}` : ""} · ${dishes} ${dishes === 1 ? "dish" : "dishes"}`;
}

export const CountTodayRow: React.FC<CountTodayRowProps> = ({ last, onCount }) => {
  const { tokens } = useInk();
  const s = kitchenLayout(tokens);
  if (!last) return null;
  return (
    <Pressable style={[s.row, s.rowTall, s.rowButton]} onPress={onCount} accessibilityRole="button" testID="count-today">
      <View style={s.label}>
        <Text style={s.rowText}>Count today's leftovers</Text>
        <Text style={s.rowSub}>{last.length ? countedLine(last) : "Not counted yet"}</Text>
      </View>
      <Text style={s.go} accessibilityElementsHidden importantForAccessibility="no">›</Text>
    </Pressable>
  );
};
