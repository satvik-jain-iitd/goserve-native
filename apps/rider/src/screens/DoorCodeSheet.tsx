// Port of GoServe web origin/main (ac13c7ab):app/src/screens/DoorCodeSheet.tsx (story 1669). The rider types the customer's 4 digit code; the fourth digit checks it.
import React, { useEffect, useRef, useState } from "react";
import { Modal, View, Text, TextInput, Pressable, StyleSheet, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";

export type CodeAnswer = { kind: "ok" } | { kind: "wrong" } | { kind: "locked" } | { kind: "net" } | { kind: "off" } | { kind: "other"; message: string };

const LINES = {
  wrong: "That code does not match this order. Ask the customer to read it again.",
  locked: "Too many wrong codes. This code is locked. Ask your admin to mark this order delivered.",
  net: "We could not check the code. Check your internet and type it again.",
  off: "The customer's code is switched off now. Close this and mark the order Delivered, as before.",
} as const;
export const SWITCHED_ON = "The customer's code is switched on now. Ask the customer for the 4 digit code on their order screen.";

export interface DoorCodeSheetProps {
  orderId: string;
  short: string;
  verify: (code: string) => Promise<CodeAnswer>; // web falls back to riderDeliver; native gets it via props (no network here)
  notice?: boolean;
  supportPhone?: string | null;
  onDelivered: () => void;
  onClose: () => void;
}

export default function DoorCodeSheet({ short, verify, notice, supportPhone, onDelivered, onClose }: DoorCodeSheetProps) {
  const [code, setCode] = useState("");
  const [line, setLine] = useState<string | null>(null);
  const [kind, setKind] = useState<"idle" | "checking" | "wrong" | "locked" | "other">("idle");
  const insets = useSafeAreaInsets();
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);

  const check = async (c: string) => {
    setKind("checking"); setLine(null);
    const a = await verify(c);
    if (!live.current) return;
    if (a.kind === "ok") { onDelivered(); return; }
    setKind(a.kind === "locked" ? "locked" : a.kind === "wrong" ? "wrong" : "other");
    setLine(a.kind === "other" ? a.message : LINES[a.kind]);
    if (a.kind !== "locked") setCode("");
  };
  const onChange = (t: string) => {
    const d = t.replace(/\D/g, "").slice(0, 4);
    setCode(d);
    if (d.length === 4) void check(d);
  };
  const disabled = kind === "locked" || kind === "checking";
  const invalid = kind === "wrong" || kind === "locked";
  const shown = line ?? (notice ? SWITCHED_ON : null);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[s.sheet, { paddingBottom: Spacing.base + insets.bottom }]}>
        <View style={s.head}>
          <Text style={s.title}>Customer's code</Text>
          <Pressable onPress={onClose} accessibilityRole="button" hitSlop={12}><Text style={s.close}>Close</Text></Pressable>
        </View>
        <Text style={s.lead}>Ask the customer for the 4 digit code on their order screen. Order {short}</Text>
        <View style={s.boxes}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[s.box, invalid && s.boxBad, disabled && s.boxOff]}><Text style={s.digit}>{code[i] ?? ""}</Text></View>
          ))}
          <TextInput style={s.hidden} value={code} onChangeText={onChange} editable={!disabled} keyboardType="number-pad" maxLength={4} autoFocus textContentType="oneTimeCode" accessibilityLabel="Customer's code" />
        </View>
        <Text accessibilityRole={line ? "alert" : undefined} style={[s.line, line || !notice ? s.err : s.meta]}>{shown}</Text>
        {supportPhone ? (
          <Pressable style={s.btn} onPress={() => Linking.openURL(`tel:${supportPhone}`)} accessibilityRole="button"><Text style={s.btnText}>Call GoServe</Text></Pressable>
        ) : null}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: Palette.ink, opacity: 0.45 },
  sheet: { backgroundColor: Palette.paper, padding: Spacing.base, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: Spacing.md, marginBottom: Spacing.sm },
  title: { flex: 1, fontFamily: FontFamilies.display, fontSize: 22, color: Palette.ink },
  close: { fontFamily: FontFamilies.bodyMedium, fontSize: 15, color: Palette.primary },
  lead: { fontFamily: FontFamilies.body, fontSize: 15, lineHeight: 22, color: Palette.textMuted, marginBottom: Spacing.base },
  boxes: { flexDirection: "row", gap: Spacing.md, justifyContent: "center", position: "relative" },
  box: { width: 56, height: 64, borderWidth: 1.5, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: Palette.paper },
  boxBad: { borderColor: Palette.error },
  boxOff: { opacity: 0.5 },
  digit: { fontFamily: FontFamilies.mono, fontSize: 26, color: Palette.ink },
  hidden: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0.01 },
  line: { minHeight: 40, marginTop: Spacing.md, fontFamily: FontFamilies.body, fontSize: 14, lineHeight: 20 },
  err: { color: Palette.error },
  meta: { color: Palette.textMuted },
  btn: { marginTop: Spacing.md, minHeight: 48, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Palette.primary, alignItems: "center", justifyContent: "center" },
  btnText: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.primary },
});
