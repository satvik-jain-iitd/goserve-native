// Demo tools: the autopilot. Port of web DemoBar (Copy-link and Reset retired in web story #938).
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Palette, Spacing } from "@goserve/design-system";

export interface DemoBarProps {
  autoOn: boolean;
  autoNote: string | null;
  onAuto: () => void;
}

export function DemoBar({ autoOn, autoNote, onAuto }: DemoBarProps) {
  return (
    <View style={styles.bar}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ selected: autoOn }}
        onPress={onAuto}
        style={[styles.btn, autoOn ? styles.btnOn : styles.btnGhost]}
      >
        <Text style={[styles.btnText, { color: autoOn ? Palette.cream : Palette.forestGreen }]}>Autopilot</Text>
      </TouchableOpacity>
      {autoNote ? (
        <Text accessibilityRole="text" accessibilityLiveRegion="polite" style={styles.note}>
          {autoNote}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, padding: Spacing.sm },
  btn: { paddingVertical: Spacing.xs, paddingHorizontal: Spacing.md, borderRadius: 6, borderWidth: 1, borderColor: Palette.forestGreen },
  btnOn: { backgroundColor: Palette.forestGreen },
  btnGhost: { backgroundColor: "transparent" },
  btnText: { fontSize: 13, fontWeight: "600" },
  note: { color: Palette.textMuted, fontSize: 13, flexShrink: 1 },
});

export default DemoBar;
