// 11-S23: the menu check list, one row per dish, for the end of the admin Menu screen. The look is the rows of
// AdminNumbers.tsx (adminLayout), QA's pick 12 Dec. Words only: a suggestion is never a price set.
import React from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import type { MenuPriceVerdict } from "@goserve/brain";
import { adminLayout } from "../screens/adminLayout";
import { menuRowText, type MenuRowView } from "./menuRowText";

export type MenuCheckListRow = MenuRowView & { dishId: string; name: string; price?: string };

const VERDICT: Record<MenuPriceVerdict, string> = {
  rose: "Before and after: rose", fell: "Before and after: fell", about_same: "Before and after: about the same", too_soon: "Too soon",
};
/** The price line of a row, from loadMenuCheck's verdict; no verdict, no line. */
export const menuVerdictWords = (v: MenuPriceVerdict | null): string | undefined => (v ? VERDICT[v] : undefined);

export const MenuCheckList: React.FC<{ rows: MenuCheckListRow[] | null; windowDays: number; testID?: string }> = ({ rows, windowDays, testID = "menu-check" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  if (!rows?.length) return <Text style={a.metaText as TextStyle} testID={testID}>No menu check yet</Text>;
  return (
    <View style={a.group as ViewStyle} accessibilityLabel="Menu check" testID={testID}>
      <Text style={a.h2 as TextStyle} accessibilityRole="header">Menu check</Text>
      {[...rows].sort((x, y) => y.plates - x.plates).map((r) => (
        <View key={r.dishId} style={a.row as ViewStyle}>
          <View style={a.label as ViewStyle}>
            <Text style={a.rowLabel as TextStyle}>{r.name}</Text>
            <Text style={a.rowSubMono as TextStyle}>{menuRowText(r, windowDays)}</Text>
            {r.price ? <Text style={a.rowSub as TextStyle}>{r.price}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
};
