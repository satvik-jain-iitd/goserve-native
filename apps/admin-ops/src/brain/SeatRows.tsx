// F4-S21: one row per decision, saying who decides it at this kitchen. QA's pick (owner delegated, 12 Dec): rows like the
// admin app's own lists, drawn as AdminDecisions draws its Rules row (the name, the words under it), under a group title.
// The words come only from seatRowsOf (F4-S24). null (the seats could not be read): nothing, so the Rules row stays alone.
import React from "react";
import { Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import { adminLayout } from "../screens/adminLayout";
import type { SeatWordsRow } from "./seatWords";
import type { DecisionKind } from "@goserve/brain";

/** onPick (W17B, live builds): a row opens its seat's sheet. Left out: plain rows, as before. */
export const SeatRows: React.FC<{ rows: SeatWordsRow[] | null; onPick?: (kind: DecisionKind) => void; testID?: string }> = ({ rows, onPick, testID = "seat-rows" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  if (!rows) return null;
  return (
    <View style={a.group as ViewStyle} testID={testID}>
      <Text style={a.h2 as TextStyle} accessibilityRole="header">Who decides at this kitchen</Text>
      {rows.map((r) => {
        const inner = (
          <View style={a.label as ViewStyle}>
            <Text style={a.rowLabel as TextStyle}>{r.label}</Text>
            <Text style={a.rowSub as TextStyle}>{r.words}</Text>
          </View>
        );
        return onPick
          ? <Pressable key={r.kind} style={a.row as ViewStyle} testID={`seat-${r.kind}`} accessibilityRole="button" accessibilityLabel={r.label} onPress={() => onPick(r.kind)}>{inner}</Pressable>
          : <View key={r.kind} style={a.row as ViewStyle} testID={`seat-${r.kind}`}>{inner}</View>;
      })}
    </View>
  );
};
