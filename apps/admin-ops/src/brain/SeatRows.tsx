// F4-S21: one row per decision, saying who decides it at this kitchen. QA's pick (owner delegated, 12 Dec): rows like the
// admin app's own lists, drawn as AdminDecisions draws its Rules row (the name, the words under it), under a group title.
// The words come only from seatRowsOf (F4-S24). null (the seats could not be read): nothing, so the Rules row stays alone.
import React from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import { adminLayout } from "../screens/adminLayout";
import type { SeatWordsRow } from "./seatWords";

export const SeatRows: React.FC<{ rows: SeatWordsRow[] | null; testID?: string }> = ({ rows, testID = "seat-rows" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  if (!rows) return null;
  return (
    <View style={a.group as ViewStyle} testID={testID}>
      <Text style={a.h2 as TextStyle} accessibilityRole="header">Who decides at this kitchen</Text>
      {rows.map((r) => (
        <View key={r.kind} style={a.row as ViewStyle} testID={`seat-${r.kind}`}>
          <View style={a.label as ViewStyle}>
            <Text style={a.rowLabel as TextStyle}>{r.label}</Text>
            <Text style={a.rowSub as TextStyle}>{r.words}</Text>
          </View>
        </View>
      ))}
    </View>
  );
};
