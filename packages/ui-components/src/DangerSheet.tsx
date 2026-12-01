// Port of web origin/main:app/src/ui/index.tsx DangerSheet (ac13c7ab): a permanent delete asks for a typed word.
// The red button wakes only when the word matches. Red on the left, the safe answer on the right, equal halves.
import React from "react";
import { View, Text, TextInput, TouchableOpacity, Modal, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";

export interface DangerSheetProps {
  title: string;
  kicker?: string;
  sentence: string;
  facts: [string, string][];
  word: string;
  value: string;
  onValue: (v: string) => void;
  confirmLabel: string;
  leaveLabel: string;
  busy?: boolean;
  error?: string | null;
  after?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export const DangerSheet: React.FC<DangerSheetProps> = (p) => {
  const asleep = p.value !== p.word || !!p.busy;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={p.onClose}>
      <View style={s.back}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={p.onClose} accessibilityLabel="Close" />
        <View style={s.sheet} accessibilityViewIsModal accessibilityLabel={p.title}>
          <Text style={s.title} accessibilityRole="header">{p.title}</Text>
          {p.kicker ? <Text style={s.kicker}>{p.kicker}</Text> : null}
          <Text style={s.sentence}>{p.sentence}</Text>
          <View style={s.facts}>
            {p.facts.map(([label, text]) => (
              <View key={label} style={s.fact}><Text style={s.factKey}>{label}</Text><Text style={s.factVal}>{text}</Text></View>
            ))}
          </View>
          <Text style={s.label}>Type <Text style={s.mono}>{p.word}</Text> to go on</Text>
          <TextInput style={s.input} value={p.value} onChangeText={p.onValue} placeholder={`e.g. ${p.word}`} placeholderTextColor={Palette.muted}
            autoCapitalize="characters" autoCorrect={false} accessibilityLabel={`Type ${p.word} to go on`} testID="danger-word" />
          {p.error ? <Text style={s.error} accessibilityRole="alert">{p.error}</Text> : null}
          <View style={s.pair}>
            <TouchableOpacity style={[s.btn, s.danger, asleep && s.off]} disabled={asleep} onPress={p.onConfirm} accessibilityRole="button" accessibilityState={{ disabled: asleep }} testID="danger-confirm">
              <Text style={s.dangerText}>{p.confirmLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.btn, s.ghost]} onPress={p.onClose} accessibilityRole="button" testID="danger-leave">
              <Text style={s.ghostText}>{p.leaveLabel}</Text>
            </TouchableOpacity>
          </View>
          {p.after ? <Text style={s.after}>{p.after}</Text> : null}
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  back: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(38, 53, 40, 0.45)" },
  sheet: { backgroundColor: Palette.surface, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md, padding: Spacing.base, paddingBottom: Spacing.lg + 24 },
  title: { ...Typography.title, color: Palette.ink },
  kicker: { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 18, color: Palette.error, marginTop: 2 },
  sentence: { ...Typography.bodyMedium, color: Palette.ink, marginTop: Spacing.md },
  facts: { marginTop: Spacing.md, borderTopWidth: 1, borderTopColor: Palette.border },
  fact: { flexDirection: "row", gap: Spacing.md, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.border },
  factKey: { width: 56, fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 20, color: Palette.muted },
  factVal: { flex: 1, ...Typography.bodyMedium, color: Palette.ink },
  label: { ...Typography.bodySmall, color: Palette.ink, marginTop: Spacing.base, marginBottom: Spacing.xs },
  mono: { fontFamily: FontFamilies.mono },
  input: { height: 48, borderWidth: 1, borderColor: Palette.muted, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, fontFamily: FontFamilies.mono, fontSize: 16, color: Palette.ink, backgroundColor: Palette.surface },
  error: { ...Typography.bodySmall, color: Palette.error, marginTop: Spacing.sm },
  pair: { flexDirection: "row", gap: Spacing.md, marginTop: Spacing.base },
  btn: { flex: 1, height: 56, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center" },
  danger: { backgroundColor: Palette.error },
  dangerText: { ...Typography.bodyMedium, color: Palette.white },
  off: { opacity: 0.4 },
  ghost: { borderWidth: 1, borderColor: Palette.forestGreen, backgroundColor: Palette.surface },
  ghostText: { ...Typography.bodyMedium, color: Palette.forestGreen },
  after: { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 18, color: Palette.muted, marginTop: Spacing.md },
});
