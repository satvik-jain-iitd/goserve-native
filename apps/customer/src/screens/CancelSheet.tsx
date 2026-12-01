// Port of web origin/main:app/src/screens/CancelSheet.tsx (ac13c7ab), board CX1-CancelSheet.
// Cancel order asks first. Only the red button cancels. Keep order, Back and a tap outside keep the order.
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Modal } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";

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

export const CancelSheet: React.FC<CancelSheetProps> = ({ visible = false, lines, kitchenName, paidOnline, onKeep, onYes }) => {
  if (!visible) return null;
  const rows: [string, string][] = [
    ["Stops", `${cancelDishes(lines)} from ${kitchenName}. No rider comes.`],
    ["You pay", paidOnline ? "If you paid online, it comes back in 5 to 7 days." : "Nothing. You pay at the door, so nothing is charged now."],
    ["After", "To eat, you place a new order. The time starts again."],
  ];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onKeep}>
      <View style={s.back}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onKeep} accessibilityLabel="Keep order" />
        <View style={s.sheet} accessibilityViewIsModal accessibilityLabel="Cancel this order?">
          <Text style={s.title} accessibilityRole="header">Cancel this order?</Text>
          <Text style={s.lead}>The kitchen has not started cooking. You can still cancel.</Text>
          <View style={s.rows}>
            {rows.map(([k, v]) => (
              <View key={k} style={s.row}>
                <Text style={s.key}>{k}</Text>
                <Text style={s.val}>{v}</Text>
              </View>
            ))}
          </View>
          {/* The red answer on the left, the safe one last on the right, equal halves. */}
          <View style={s.pair}>
            <TouchableOpacity style={[s.btn, s.danger]} onPress={onYes} accessibilityRole="button" testID="cancel-yes">
              <Text style={s.dangerText}>Yes, cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.btn, s.ghost]} onPress={onKeep} accessibilityRole="button" testID="cancel-keep">
              <Text style={s.ghostText}>Keep order</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  back: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(38, 53, 40, 0.45)" },
  sheet: { backgroundColor: Palette.surface, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md, padding: Spacing.base, paddingBottom: Spacing.lg + 24 },
  title: { ...Typography.title, color: Palette.ink },
  lead: { ...Typography.bodyMedium, color: Palette.ink, marginTop: Spacing.sm },
  rows: { marginTop: Spacing.base, borderTopWidth: 1, borderTopColor: Palette.border },
  row: { flexDirection: "row", gap: Spacing.md, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.border },
  key: { width: 72, fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 20, color: Palette.muted },
  val: { flex: 1, ...Typography.bodyMedium, color: Palette.ink },
  pair: { flexDirection: "row", gap: Spacing.md, marginTop: Spacing.base },
  btn: { flex: 1, height: 56, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center" },
  danger: { backgroundColor: Palette.error },
  dangerText: { ...Typography.bodyMedium, color: Palette.white },
  ghost: { borderWidth: 1, borderColor: Palette.forestGreen, backgroundColor: Palette.surface },
  ghostText: { ...Typography.bodyMedium, color: Palette.forestGreen },
});
