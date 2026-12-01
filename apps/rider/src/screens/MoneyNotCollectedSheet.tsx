// Port of GoServe web origin/main (ac13c7ab):app/src/screens/MoneyNotCollectedSheet.tsx (story 1319). Data via props; the parent does the call and owns the error line.
// Red Not collected on the left stays asleep until a reason is picked; Go back on the right (web and the owner rule agree).
import React, { useState } from "react";
import { View, Text, Pressable, TextInput, Modal, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";

const REASONS = [
  ["says_already_paid", "Says it is already paid"],
  ["will_pay_later", "Will pay later"],
  ["did_not_have_money", "Did not have the money"],
  ["other", "Other"],
] as const;

export interface MoneyNotCollectedSheetProps {
  short: string;
  amount: string;
  busy?: boolean;
  error?: string | null;
  onSubmit: (reason: string, note: string | null) => void;
  onClose: () => void;
}

export default function MoneyNotCollectedSheet({ short, amount, busy = false, error, onSubmit, onClose }: MoneyNotCollectedSheetProps) {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const words = note.trim();
  const ready = reason !== null && (reason !== "other" || (words.length >= 1 && words.length <= 200));
  const send = () => { if (ready && !busy) onSubmit(reason!, reason === "other" ? words : null); };

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[s.sheet, { paddingBottom: Spacing.base + insets.bottom }]}>
        <View style={s.head}>
          <Text style={s.title}>Money not collected</Text>
          <Pressable onPress={onClose} accessibilityRole="button" hitSlop={12}><Text style={s.close}>Close</Text></Pressable>
        </View>
        <Text style={s.lead}>Order {short} · {amount}. Why? Pick one.</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Why the money was not collected">
          {REASONS.map(([key, label]) => {
            const on = reason === key;
            return (
              <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setReason(key)} style={[s.row, on && s.rowOn]}>
                <View style={[s.dot, on && s.dotOn]} />
                <Text style={s.rowText}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        {reason === "other" && (
          <View style={s.field}>
            <Text style={s.label}>Say why</Text>
            <TextInput value={note} onChangeText={setNote} maxLength={200} style={s.input} accessibilityLabel="Say why" />
          </View>
        )}
        {error ? <Text accessibilityRole="alert" style={s.err}>{error}</Text> : null}
        <View style={s.pair}>
          <Pressable disabled={!ready || busy} onPress={send} accessibilityRole="button" style={[s.btn, s.danger, (!ready || busy) && s.off]}>
            <Text style={s.dangerText}>Not collected</Text>
          </Pressable>
          <Pressable onPress={onClose} accessibilityRole="button" style={[s.btn, s.ghost]}>
            <Text style={s.ghostText}>Go back</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: Palette.ink, opacity: 0.45 },
  sheet: { backgroundColor: Palette.paper, padding: Spacing.base, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: Spacing.md, marginBottom: Spacing.xs },
  title: { flex: 1, fontFamily: FontFamilies.display, fontSize: 22, color: Palette.ink },
  close: { fontFamily: FontFamilies.bodyMedium, fontSize: 15, color: Palette.primary },
  lead: { fontFamily: FontFamilies.body, fontSize: 15, lineHeight: 22, color: Palette.textMuted, marginBottom: Spacing.md },
  row: { flexDirection: "row", alignItems: "center", minHeight: 48, borderWidth: 1.5, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, marginBottom: Spacing.sm },
  rowOn: { borderColor: Palette.primary },
  dot: { width: 18, height: 18, borderRadius: Radius.full, borderWidth: 2, borderColor: Palette.outlineVariant, marginRight: Spacing.md },   // a radio mark, not a button: it stays round
  dotOn: { borderColor: Palette.primary, borderWidth: 6 },
  rowText: { fontFamily: FontFamilies.body, fontSize: 16, color: Palette.ink },
  field: { marginTop: Spacing.xs },
  label: { fontFamily: FontFamilies.bodyMedium, fontSize: 14, color: Palette.ink, marginBottom: Spacing.xs },
  input: { minHeight: 48, borderWidth: 1.5, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, fontFamily: FontFamilies.body, fontSize: 16, color: Palette.ink, backgroundColor: Palette.paper },
  err: { fontFamily: FontFamilies.bodyMedium, fontSize: 14, color: Palette.error, marginTop: Spacing.sm },
  pair: { flexDirection: "row", gap: Spacing.md, marginTop: Spacing.base, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: Palette.hairline },
  btn: { flex: 1, minHeight: 48, borderRadius: Radius.sm, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  danger: { backgroundColor: Palette.error, borderColor: Palette.error },
  dangerText: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.onPrimary },
  ghost: { borderColor: Palette.primary, backgroundColor: "transparent" },
  ghostText: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.primary },
  off: { opacity: 0.5 },
});
