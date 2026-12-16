// 11-S23: the menu check list, one row per dish, for the end of the admin Menu screen. The look is the rows of
// AdminNumbers.tsx (adminLayout), QA's pick 12 Dec. Words only: a suggestion is never a price set.
// Frame C (owner's pick): three groups, the facts in the mono line, the action as plain words on the right.
import React from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import type { MenuPriceVerdict } from "@goserve/brain";
import { adminLayout } from "../screens/adminLayout";
import { formatRupees } from "@goserve/shared-utils";
import { menuRowText, type MenuRowView } from "./menuRowText";

export type MenuCheckListRow = MenuRowView & { dishId: string; name: string; price?: string };

const VERDICT: Record<MenuPriceVerdict, string> = {
  rose: "Before and after: rose", fell: "Before and after: fell", about_same: "Before and after: about the same", too_soon: "Too soon",
};
/** The price line of a row, from loadMenuCheck's verdict; no verdict, no line. */
export const menuVerdictWords = (v: MenuPriceVerdict | null): string | undefined => (v ? VERDICT[v] : undefined);

const NEEDS = new Set(["fix_the_food", "think_of_dropping", "try_price", "show_it_more"]);
const ACT: Record<string, string> = { keep: "Keep", show_it_more: "Show it more", think_of_dropping: "Think of dropping", fix_the_food: "Fix the food", wait: "Wait" };
const unsure = (r: MenuCheckListRow) => r.kind === "too_few" || r.kind === "no_cost";
const actOf = (r: MenuCheckListRow): string =>
  r.kind === "no_cost" ? "Set the cost" : r.say === "try_price" ? (r.tryPricePaise ? `Try ${formatRupees(r.tryPricePaise)}` : "") : ACT[r.say] ?? "";
const groupsOf = (rows: MenuCheckListRow[]): [string, MenuCheckListRow[]][] => {
  const sorted = [...rows].sort((x, y) => y.plates - x.plates);
  return ([
    ["Needs a look", sorted.filter((r) => !unsure(r) && NEEDS.has(r.say))],
    ["Fine as it is", sorted.filter((r) => !unsure(r) && r.say === "keep")],
    ["Not enough to say yet", sorted.filter((r) => unsure(r) || (!NEEDS.has(r.say) && r.say !== "keep"))],
  ] as [string, MenuCheckListRow[]][]).filter(([, rs]) => rs.length > 0);
};

export const MenuCheckList: React.FC<{ rows: MenuCheckListRow[] | null; windowDays: number; testID?: string }> = ({ rows, windowDays, testID = "menu-check" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  if (!rows?.length) return <Text style={a.metaText as TextStyle} testID={testID}>No menu check yet</Text>;
  return (
    <View accessibilityLabel="Menu check" testID={testID}>
      {groupsOf(rows).map(([head, rs]) => (
        <View key={head} style={a.group as ViewStyle}>
          <View style={{ flexDirection: "row" }} accessibilityRole="header">
            <Text style={a.h2 as TextStyle}>{head} </Text>
            <Text style={[a.h2 as TextStyle, a.h2Count as TextStyle]}>{rs.length}</Text>
          </View>
          {rs.map((r) => (
            <View key={r.dishId} style={a.row as ViewStyle}>
              <View style={a.label as ViewStyle}>
                <Text style={a.rowLabel as TextStyle}>{r.name}</Text>
                <Text style={a.rowSubMono as TextStyle}>{menuRowText({ ...r, say: "" }, windowDays)}</Text>
                {r.price ? <Text style={a.rowSub as TextStyle}>{r.price}</Text> : null}
              </View>
              <Text style={[a.rowBold as TextStyle, { color: tokens.color.mdPrimary }]}>{actOf(r)}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};
