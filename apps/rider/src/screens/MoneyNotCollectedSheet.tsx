// Native port of GoServe web MoneyNotCollectedSheet (origin/main). Data via props; the parent does the network call.
import React, { useState } from "react";
import { View, Text, Pressable, TextInput, Modal, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";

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
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const words = note.trim();
  const ready = reason !== null && (reason !== "other" || (words.length >= 1 && words.length <= 200));
  const send = () => { if (ready && !busy) onSubmit(reason!, reason === "other" ? words : null); };

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.scrim} onPress={onClose} />
      <View style={s.sheet}>
        <Text style={s.title}>Money not collected</Text>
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
            <TextInput value={note} onChangeText={setNote} maxLength={200} style={s.input} />
          </View>
        )}
        {error ? <Text accessibilityRole="alert" style={s.err}>{error}</Text> : null}
        <View style={s.pair}>
          <Pressable disabled={!ready || busy} onPress={send} style={[s.btn, s.danger, (!ready || busy) && s.off]}>
            <Text style={s.dangerText}>Not collected</Text>
          </Pressable>
          <Pressable onPress={onClose} style={[s.btn, s.ghost]}>
            <Text style={s.ghostText}>Go back</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const P: any = Palette, R: any = Radius, S: any = Spacing, T: any = Typography;
const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { backgroundColor: P.surface ?? "#fff", padding: S.lg ?? 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  title: { fontSize: 20, fontWeight: "700", color: P.text ?? "#111", marginBottom: 4, fontFamily: T?.fontFamily },
  lead: { fontSize: 15, color: P.textSecondary ?? "#555", marginBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: P.border ?? "#ddd", borderRadius: R.sm ?? 6, padding: 14, marginBottom: 8 },
  rowOn: { borderColor: P.primary ?? "#e23744" },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: P.border ?? "#bbb", marginRight: 12 },
  dotOn: { borderColor: P.primary ?? "#e23744", borderWidth: 6 },
  rowText: { fontSize: 16, color: P.text ?? "#111" },
  field: { marginTop: 4 },
  label: { fontSize: 14, color: P.text ?? "#111", marginBottom: 6 },
  input: { borderWidth: 1, borderColor: P.border ?? "#ddd", borderRadius: R.sm ?? 6, padding: 12, fontSize: 16, backgroundColor: P.surface ?? "#fff" },
  err: { color: P.danger ?? "#c62828", marginTop: 8, fontSize: 14 },
  pair: { flexDirection: "row", gap: 12, marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: P.border ?? "#ddd" },
  btn: { flex: 1, height: 52, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  danger: { backgroundColor: P.danger ?? "#c62828" },
  dangerText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  ghost: { borderWidth: 1, borderColor: P.border ?? "#ccc", backgroundColor: "transparent" },
  ghostText: { color: P.text ?? "#111", fontSize: 16, fontWeight: "600" },
  off: { opacity: 0.4 },
});
