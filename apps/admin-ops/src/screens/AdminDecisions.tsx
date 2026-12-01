import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";

// Port of web AdminDecisions (story #263/#1068). Rules is the only engine: a checked, disabled radio.
export interface AdminDecisionsProps {
  testID?: string;
}

export const AdminDecisions: React.FC<AdminDecisionsProps> = ({ testID = "admin-decisions" }) => (
  <View style={styles.group} testID={testID} accessibilityLabel="Decisions">
    <Text style={styles.title} accessibilityRole="header">Decisions</Text>
    <Text style={styles.meta}>Who picks the rider for each ready order.</Text>
    <View style={styles.row} accessibilityRole="radio" accessibilityState={{ checked: true, disabled: true }} testID="engine-rules">
      <View style={styles.label}>
        <Text style={styles.rowLabel}>Rules</Text>
        <Text style={styles.rowSub}>Free rider with the fewest trips, then the shortest way. No outside call. Cost zero.</Text>
      </View>
      <View style={styles.radio}><View style={styles.dot} /></View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  group: { backgroundColor: Palette.cream, padding: Spacing.lg, borderRadius: Radius.md, borderWidth: 1, borderColor: Palette.borderMuted },
  title: { fontFamily: FontFamilies.serif, fontSize: 20, color: Palette.forestGreen },
  meta: { fontFamily: FontFamilies.sansMedium, fontSize: 13, color: Palette.textMuted, marginBottom: Spacing.md },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: Spacing.md },
  label: { flex: 1, marginRight: Spacing.md },
  rowLabel: { fontFamily: FontFamilies.sansMedium, fontSize: 15, color: Palette.forestGreen },
  rowSub: { fontFamily: FontFamilies.sansMedium, fontSize: 13, color: Palette.textMuted },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Palette.forestGreen, alignItems: "center", justifyContent: "center", opacity: 0.6 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Palette.forestGreen },
});

export default AdminDecisions;
