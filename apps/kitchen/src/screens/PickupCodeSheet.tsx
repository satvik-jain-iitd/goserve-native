// Port of web origin/main (ac13c7ab):app/src/screens/PickupCodeSheet.tsx, board k3code. The cook types the rider's 4 digit code.
// The fourth digit checks it; there is no button. Right: a tick, "Given to the rider", the sheet closes by itself. Wrong: boxes empty and red, one red line.
// Web runs the check inside the sheet (kitchenHandover). Here the parent runs it and passes the result kind and line, so each state can be drawn and tested.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";

export const LINES = {
  wrong: "That code does not match this order. Ask the rider to read it again.",
  locked: "Too many wrong codes. This code is locked. Ask your admin to hand this order over.",
  net: "We could not check the code. Check your internet and type it again.",
  off: "The hand-over code is switched off now. The rider can tap Picked up, as before.",
} as const;

export type PickupKind = "idle" | "checking" | "wrong" | "locked" | "other" | "done";
/** What a check answers, as web's kitchenHandover does. */
export type PickupAnswer = { kind: "ok" } | { kind: keyof typeof LINES } | { kind: "other"; message: string };

export interface PickupCodeSheetProps {
  ticket: string;
  short: string;
  kind: PickupKind;
  line?: string | null;
  resetKey?: number;
  onFull: (code: string) => void;
  onClose: () => void;
}

export function PickupCodeSheet({ ticket, short, kind, line, resetKey = 0, onFull, onClose }: PickupCodeSheetProps) {
  const [code, setCode] = useState("");
  const input = useRef<React.ElementRef<typeof TextInput>>(null);
  useEffect(() => { setCode(""); }, [resetKey]);   // empty boxes to type again
  useEffect(() => { if (kind !== "done") return; const t = setTimeout(onClose, 1500); return () => clearTimeout(t); }, [kind, onClose]);

  const invalid = kind === "wrong" || kind === "locked";
  const disabled = kind === "locked" || kind === "checking";

  const header = (title: string) => (
    <View style={s.head}>
      <Text style={s.title}>{title}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={s.close}>
        <Text style={s.closeX}>×</Text>
      </Pressable>
    </View>
  );

  if (kind === "done") return (
    <View style={s.sheet}>
      {header("Handed over")}
      <View accessibilityRole="summary" style={s.doneRow}>
        <View style={s.tick}><Text style={s.tickTxt}>✓</Text></View>
        <View>
          <Text style={s.b}>Given to the rider</Text>
          <Text style={s.p}>Order {short} is on the way.</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={s.sheet}>
      {header("Rider's code")}
      <Text style={s.lead}>Ask the rider for the 4 digit code. Order {short} · {ticket}</Text>
      <Pressable onPress={() => input.current?.focus()} style={s.boxes} disabled={disabled}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[s.box, code.length === i && s.boxOn, invalid && s.boxBad, disabled && s.off]}>
            <Text style={s.digit}>{code[i] ?? ""}</Text>
          </View>
        ))}
      </Pressable>
      <TextInput
        ref={input} value={code} editable={!disabled} autoFocus keyboardType="number-pad" maxLength={4}
        style={s.hidden} accessibilityLabel="Rider's code"
        onChangeText={(t) => { const c = t.replace(/\D/g, "").slice(0, 4); setCode(c); if (c.length === 4) onFull(c); }}
      />
      <Text accessibilityRole={line ? "alert" : undefined} style={s.err}>{line ?? ""}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { backgroundColor: Palette.paper, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md, padding: Spacing.base },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: Spacing.md },
  title: { fontFamily: FontFamilies.display, fontSize: 22, color: Palette.ink },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: Radius.sm },
  closeX: { fontSize: 24, color: Palette.textMuted },
  lead: { fontFamily: FontFamilies.body, fontSize: 15, lineHeight: 22, color: Palette.ink, marginBottom: Spacing.base },
  boxes: { flexDirection: "row", gap: Spacing.md, justifyContent: "center" },
  box: { width: 56, height: 64, borderWidth: 1.5, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: Palette.paper },
  boxOn: { borderColor: Palette.primary },   // the box that takes the next digit: its own border turns the brand colour
  boxBad: { borderColor: Palette.error },
  off: { opacity: 0.5 },
  digit: { fontFamily: FontFamilies.mono, fontSize: 28, color: Palette.ink },
  hidden: { position: "absolute", opacity: 0, width: 1, height: 1 },
  err: { fontFamily: FontFamilies.bodyMedium, minHeight: 40, marginTop: Spacing.md, fontSize: 14, color: Palette.error },
  doneRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md, paddingBottom: Spacing.md },
  tick: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: Palette.veg },
  tickTxt: { color: Palette.onPrimary, fontSize: 20 },
  b: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.ink },
  p: { fontFamily: FontFamilies.body, fontSize: 14, color: Palette.textMuted },
});
