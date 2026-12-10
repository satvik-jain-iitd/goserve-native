// Port of web 62d2cf4:app/src/screens/CancelSheet.tsx (story 1227, board CX1-CancelSheet). Cancel order asks first. Only the
// red button cancels. Keep order, Back and a tap outside keep the order. No close control in the head (story 1565).
// Parity pass 1 (state cancel-sheet), from web's numbers as a phone draws them: the shared sheet with its glass, the lead,
// the three rows (.ui-cancel-rows, the same rows as the danger sheet's facts), and the pair: the red answer on the left,
// the safe one last on the right, equal halves (story 1702).
import React from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkButton, InkSheet, dangerLayout, sheetLayout, useInk } from "@goserve/ui-components";

export interface CancelSheetProps {
  visible?: boolean;
  lines: { name: string; qty: number }[];
  kitchenName: string;
  paidOnline: boolean;
  onKeep: () => void;
  onYes: () => void;
}

export const cancelDishes = (lines: { name: string; qty: number }[]): string =>
  lines.map((l) => `${l.qty} × ${l.name}`).join(" and ");

/** Web's numbers (ui.css 548-549, 624, 964-966): 12 under the lead; each row 10 above and below with a line under it;
 *  the pair 20 under the rows (the sheet's own 12 plus 8), 12 between the halves. */
export const cancelLayout = {
  acts: { flexDirection: "row", gap: 12, paddingTop: 8 },
  half: { flex: 1, paddingHorizontal: 12 },
} as const;

export const CancelSheet: React.FC<CancelSheetProps> = ({ visible = false, lines, kitchenName, paidOnline, onKeep, onYes }) => {
  const { tokens } = useInk();
  if (!visible) return null;
  const sheet = sheetLayout(tokens);
  const d = dangerLayout(tokens);
  const rows: [string, string][] = [
    ["Stops", `${cancelDishes(lines)} from ${kitchenName}. No rider comes.`],
    ["You pay", paidOnline ? "If you paid online, it comes back in 5 to 7 days." : "Nothing. You pay at the door, so nothing is charged now."],
    ["After", "To eat, you place a new order. The time starts again."],
  ];
  return (
    <InkSheet label="Cancel this order?" onClose={onKeep} testID="cancel-sheet">
      <View style={sheet.head as ViewStyle}><Text accessibilityRole="header" style={sheet.title}>Cancel this order?</Text></View>
      <Text style={sheet.lead as TextStyle}>The kitchen has not started cooking. You can still cancel.</Text>
      <View>
        {rows.map(([k, v]) => (
          <View key={k} style={d.fact as ViewStyle}>
            <Text style={d.factKey as TextStyle}>{k}</Text>
            <Text style={d.factVal as TextStyle}>{v}</Text>
          </View>
        ))}
      </View>
      <View style={cancelLayout.acts as ViewStyle}>
        <InkButton label="Yes, cancel" variant="danger" onPress={onYes} style={cancelLayout.half} testID="cancel-yes" />
        <InkButton label="Keep order" variant="ghost" onPress={onKeep} style={cancelLayout.half} testID="cancel-keep" />
      </View>
    </InkSheet>
  );
};
