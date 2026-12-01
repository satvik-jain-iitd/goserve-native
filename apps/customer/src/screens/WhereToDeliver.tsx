// Port of origin/main:app/src/screens/WhereToDeliver.tsx (Story 1548).
// A box that must be answered: no close button, no tap outside, Back does nothing.
// Outline button above, filled one last. The line under it keeps its space so the box height never changes.
import React from "react";
import { Modal, View, Text, Pressable, StyleSheet } from "react-native";
import { Palette, Radius, Spacing } from "@goserve/design-system";

export interface WhereToDeliverProps {
  served: boolean;
  onOther: () => void;
  onCurrent: () => void;
}

export default function WhereToDeliver({ served, onOther, onCurrent }: WhereToDeliverProps) {
  return (
    <Modal transparent animationType="slide" visible onRequestClose={() => {}}>
      <View style={s.back}>
        <View style={s.sheet} accessibilityViewIsModal accessibilityLabel="Where should we deliver?">
          <Text style={s.title} accessibilityRole="header">Where should we deliver?</Text>
          <Pressable accessibilityRole="button" onPress={onOther} style={[s.btn, s.ghost]}>
            <Text style={[s.btnText, { color: Palette.primary }]}>☰  Use another address</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !served }}
            disabled={!served}
            onPress={onCurrent}
            style={[s.btn, s.filled, !served && s.off]}
          >
            <Text style={[s.btnText, { color: Palette.onPrimary }]}>◎  Use current location</Text>
          </Pressable>
          <Text style={s.not} accessibilityLiveRegion="polite">{served ? " " : "We do not deliver here yet"}</Text>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    backgroundColor: Palette.surface,
    borderTopLeftRadius: Radius.l,
    borderTopRightRadius: Radius.l,
    padding: 20,
    paddingBottom: 24 + 16,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: "700", color: Palette.ink, marginBottom: Spacing.xs },
  btn: { minHeight: 52, borderRadius: Radius.s, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  ghost: { borderWidth: 1.5, borderColor: Palette.primary, backgroundColor: Palette.surface },
  filled: { backgroundColor: Palette.primary },
  off: { opacity: 0.45 },
  btnText: { fontSize: 16, fontWeight: "600" },
  not: { minHeight: 20, textAlign: "center", fontSize: 14, color: Palette.ink },
});
