// Epic 6 (6-S20): the waste rows of one kitchen day. The look is the tiles and the Per kitchen rows of AdminNumbers.tsx
// (adminLayout), so no new frame pick. Rows show dish names, plates and rupees only: nothing personal.
import React from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import { formatRupees } from "@goserve/shared-utils";
import { WASTE_PARAMS, type WasteDay } from "@goserve/brain";
import { adminLayout } from "../screens/adminLayout";

const pct = (share: number) => `${Math.round(share * 1000) / 10}%`;

/** "40 cooked · 31 sold · 6 left"; carried and lost plates only when there are some. */
export function wasteRowWords(row: WasteDay["rows"][number]): string {
  if (row.note === "not counted") return `Not counted · ${row.sold} sold`;
  return [
    row.carriedIn > 0 ? `${row.carriedIn} carried in` : null, `${row.cooked} cooked`, `${row.sold} sold`,
    row.lost > 0 ? `${row.lost} lost` : null, `${row.left} left`,
  ].filter(Boolean).join(" · ");
}

export interface WasteDayBlockProps { day: WasteDay | null; testID?: string }

export const WasteDayBlock: React.FC<WasteDayBlockProps> = ({ day, testID = "waste-day" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  return (
    <View style={a.group as ViewStyle} accessibilityLabel="Waste today" testID={testID}>
      <Text style={a.h2 as TextStyle} accessibilityRole="header">Waste today</Text>
      {!day ? <Text style={a.metaText as TextStyle}>No counts yet</Text> : (
        <>
          <View style={a.stats as ViewStyle}>
            <View style={a.stat as ViewStyle} testID="tile-waste">
              <Text style={a.statV as TextStyle}>{day.share === null ? "Cannot be counted" : `${pct(day.share)} left over`}</Text>
              <Text style={a.statS as TextStyle}>Goal: under {pct(WASTE_PARAMS.goal)}</Text>
            </View>
          </View>
          {day.rows.map((r) => (
            <View key={r.dishId} style={a.row as ViewStyle}>
              <View style={a.label as ViewStyle}>
                <Text style={a.rowLabel as TextStyle}>{r.dishName}</Text>
                <Text style={a.rowSubMono as TextStyle}>{wasteRowWords(r)}</Text>
                {r.check.state === "check" && <Text style={a.rowLabel as TextStyle}>{r.check.words}</Text>}
              </View>
              <Text style={a.mono as TextStyle}>{r.money.totalPaise === null ? "Cost not set" : formatRupees(r.money.totalPaise)}</Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
};
