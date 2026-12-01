// Port of origin/main:app/src/screens/PickupCodeSheet.tsx. The cook types the rider's 4 digit code; the fourth digit checks it.
// Data via props: the parent runs the check and passes back the result kind and line.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";

export const LINES = {
  wrong: "That code does not match this order. Ask the rider to read it again.",
  locked: "Too many wrong codes. This code is locked. Ask your admin to hand this order over.",
  net: "We could not check the code. Check your internet and type it again.",
  off: "The hand-over code is switched off now. The rider can tap Picked up, as before.",
} as const;

export type PickupKind = "idle" | "checking" | "wrong" | "locked" | "other" | "done";

export interface PickupCodeSheetProps {
  ticket: string;
  short: string;
  kind: PickupKind;
  line?: string | null;
  resetKey?: number;
  onFull: (code: string) => void;
  onClose: () => void;
}

export default function PickupCodeSheet({ ticket, short, kind, line, resetKey = 0, onFull, onClose }: PickupCodeSheetProps) {
  const [code, setCode] = useState("");
  const input = useRef<any>(null);
  useEffect(() => { setCode(""); }, [resetKey]);
  useEffect(() => { if (kind !== "done") return; const t = setTimeout(onClose, 1500); return () => clearTimeout(t); }, [kind, onClose]);

  const invalid = kind === "wrong" || kind === "locked";
  const disabled = kind === "locked" || kind === "checking";
  const P = Palette as any, R = Radius as any, S = Spacing as any, T = Typography as any;

  const header = (title: string) => (
    <View style={s.head}>
      <Text style={[s.title, { fontFamily: T?.fontFamily?.bold }]}>{title}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={[s.close, { borderRadius: R?.sm ?? 6 }]}>
        <Text style={s.closeX}>×</Text>
      </Pressable>
    </View>
  );

  if (kind === "done") return (
    <View style={[s.sheet, { padding: S?.lg ?? 16 }]}>
      {header("Handed over")}
      <View accessibilityRole="summary" style={s.doneRow}>
        <View style={[s.tick, { backgroundColor: P?.success ?? "#16a34a" }]}><Text style={s.tickTxt}>✓</Text></View>
        <View>
          <Text style={s.b}>Given to the rider</Text>
          <Text style={s.p}>Order {short} is on the way.</Text>
        </View>
      </View>
    </View>
  );

  const red = P?.danger ?? P?.error ?? "#dc2626";
  return (
    <View style={[s.sheet, { padding: S?.lg ?? 16 }]}>
      {header("Rider's code")}
      <Text style={s.lead}>Ask the rider for the 4 digit code. Order {short} · {ticket}</Text>
      <Pressable onPress={() => input.current?.focus()} style={s.boxes} disabled={disabled}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[s.box, { borderRadius: R?.sm ?? 6, borderColor: invalid ? red : code.length === i ? (P?.brand ?? P?.primary ?? "#111") : "#d4d4d4" }, disabled && { opacity: 0.5 }]}>
            <Text style={s.digit}>{code[i] ?? ""}</Text>
          </View>
        ))}
      </Pressable>
      <TextInput
        ref={input} value={code} editable={!disabled} autoFocus keyboardType="number-pad" maxLength={4}
        style={s.hidden} accessibilityLabel="Rider's code"
        onChangeText={(t) => { const c = t.replace(/\D/g, "").slice(0, 4); setCode(c); if (c.length === 4) onFull(c); }}
      />
      <Text accessibilityRole={line ? "alert" : undefined} style={[s.err, { color: red }]}>{line ?? ""}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { backgroundColor: "#fff", borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  title: { fontSize: 20, fontWeight: "700", color: "#111" },
  close: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  closeX: { fontSize: 24, color: "#444" },
  lead: { fontSize: 15, color: "#444", marginBottom: 16 },
  boxes: { flexDirection: "row", gap: 12, justifyContent: "center" },
  box: { width: 56, height: 64, borderWidth: 2, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  digit: { fontSize: 28, fontWeight: "700", color: "#111" },
  hidden: { position: "absolute", opacity: 0, width: 1, height: 1 },
  err: { minHeight: 40, marginTop: 12, fontSize: 14 },
  doneRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  tick: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  tickTxt: { color: "#fff", fontSize: 20, fontWeight: "700" },
  b: { fontSize: 16, fontWeight: "700", color: "#111" },
  p: { fontSize: 14, color: "#444" },
});
