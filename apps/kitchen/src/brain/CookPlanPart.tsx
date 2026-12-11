// 5-S27: draws the cook plan rows of 5-S18. QA's pick (owner delegated, 12 Dec, same as 5-S19): the dish on the left
// in the row's label, its plan line under it. A pot clash is in full ink with a mark, as an alert (design rule 28).
// Same styles as the rest of Today (kitchenLayout); no size is typed here.
// The file is CookPlanPart, not the card's CookPlanRows: that name clashes with cookPlanRows.ts on a case-blind disk.
import React from "react";
import { View, Text } from "react-native";
import { useInk } from "@goserve/ui-components";
import { kitchenLayout } from "../screens/KitchenScreen";
import type { CookPlanRow } from "./cookPlanRows";

export const CookPlanRows: React.FC<{ rows: CookPlanRow[]; testID?: string }> = ({ rows, testID }) => {
  const { tokens } = useInk();
  const s = kitchenLayout(tokens);
  return (
    <View style={s.group} testID={testID}>
      <Text style={s.h2} accessibilityRole="header">Cook plan today</Text>
      {rows.map((r, i) => (
        <View key={i} style={[s.row, s.rowTall]} accessibilityRole={r.kind === "clash" ? "alert" : undefined}>
          {r.kind === "dish" ? (
            <View style={s.label}>
              <Text style={s.rowLabel}>{r.title}</Text>
              <Text style={s.rowSub}>{r.line}</Text>
            </View>
          ) : r.kind === "clash" ? (
            <>
              <Text style={[s.rowLabel, { flex: 1 }]}>{r.title}</Text>
              <Text style={[s.go, { color: tokens.color.mdError }]} accessibilityElementsHidden importantForAccessibility="no">!</Text>
            </>
          ) : <Text style={s.rowText}>{r.title}</Text>}
        </View>
      ))}
    </View>
  );
};
