// 12-S23: the photo share of each kitchen for one day, a group on the Numbers page (QA's frame pick, 12 Dec 2026).
// The look is the Per kitchen group of AdminNumbers.tsx (adminLayout). The line is 12-S22's packShareWords.
// The parent joins readPackRecordsOfDay (12-S21) with the handover times (F1-S22) and calls packShareOf (12-S05).
import React from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import type { PackShare } from "@goserve/brain";
import { adminLayout } from "../screens/adminLayout";
import { packShareWords } from "./packShareWords";

export type PackShareRow = { kitchenId: string; kitchenName: string; share: PackShare | null };

/** rows null: the read failed, so nothing is drawn. */
export const PackShareRows: React.FC<{ rows: PackShareRow[] | null; testID?: string }> = ({ rows, testID = "pack-share" }) => {
  const { tokens } = useInk();
  if (!rows) return null;
  const a = adminLayout(tokens);
  return (
    <View style={a.group as ViewStyle} accessibilityLabel="Packed bag photo" testID={testID}>
      <Text style={a.h2 as TextStyle} accessibilityRole="header">Packed bag photo</Text>
      {rows.length === 0 && <Text style={a.metaText as TextStyle}>No kitchen to show</Text>}
      {rows.map((r) => (
        <View key={r.kitchenId} style={a.row as ViewStyle}>
          <View style={a.label as ViewStyle}>
            <Text style={a.rowLabel as TextStyle}>{r.kitchenName}</Text>
            <Text style={a.rowSub as TextStyle}>{packShareWords(r.share)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
};
