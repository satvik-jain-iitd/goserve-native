// Port of web 62d2cf4:app/src/screens/DoorCodeSheet.tsx (story 1669, epic 1652, board k4door). The rider types the
// customer's code at the door: 6 digits, 4 for an order made before story 1942. The last digit checks it; there is no button.
// The right code ends the sheet and the order is Delivered. The way out is a call: an admin marks it Delivered (story 1671).
// Parity pass 1 (state rider-door-code), from web's numbers as a phone draws them: the shared sheet with its glass and
// Close link, the lead, the shared code boxes, the line kept free under them, "Call GoServe" as web's .ui-rx-link.
import React, { useEffect, useRef, useState } from "react";
import { Linking, Pressable, Text, type TextStyle, type ViewStyle } from "react-native";
import { InkCodeBoxes, InkSheet, InkSheetHead, inkType, sheetLayout, useInk, type InkTokens } from "@goserve/ui-components";

export type CodeAnswer = { kind: "ok" } | { kind: "wrong" } | { kind: "locked" } | { kind: "net" } | { kind: "off" } | { kind: "other"; message: string };

export const LINES = {
  wrong: "That code does not match this order. Ask the customer to read it again.",
  locked: "Too many wrong codes. This code is locked. Ask your admin to mark this order delivered.",
  net: "We could not check the code. Check your internet and type it again.",
  off: "The customer's code is switched off now. Close this and mark the order Delivered, as before.",
} as const;
/** The words follow the boxes: "6 digit code", or "4 digit code" for an older order (web's codeWords). */
export const codeWords = (len: number) => `${len} digit code`;
export const switchedOn = (len: number) => `The customer's code is switched on now. Ask the customer for the ${codeWords(len)} on their order screen.`;

export interface DoorCodeSheetProps {
  orderId: string;
  short: string;
  verify: (code: string) => Promise<CodeAnswer>;   // web falls back to riderDeliver; native gets it via props (no network here)
  notice?: boolean;
  supportPhone?: string | null;
  /** 6; 4 for an order made before story 1942. ponytail: web reads it per order (useCodeLength); the mock has no such field. */
  codeLength?: number;
  onDelivered: () => void;
  onClose: () => void;
}

/** Web's numbers (ui.css 30, 371-374, 1152-1155): the code line keeps two lines free, in the error colour, or muted for the
 *  switched-on notice; the call link is 44 high, 14 muted and underlined. */
export const doorLayout = ({ color }: InkTokens) =>
  ({
    line: { minHeight: 39.2, ...inkType("body", 600, 14, 19.6), color: color.mdError },
    notice: { minHeight: 39.2, ...inkType("body", 400, 14, 19.6), color: color.textMuted },
    call: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center" },
    callText: { ...inkType("body", 400, 14, 20.3), color: color.textMuted, textDecorationLine: "underline" },
  }) as const;

export default function DoorCodeSheet({ short, verify, notice, supportPhone, codeLength = 6, onDelivered, onClose }: DoorCodeSheetProps) {
  const { tokens } = useInk();
  const s = doorLayout(tokens);
  const lead = sheetLayout(tokens).lead;
  const [line, setLine] = useState<string | null>(null);
  const [kind, setKind] = useState<"idle" | "checking" | "wrong" | "locked" | "other">("idle");
  const [reset, setReset] = useState(0);
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);

  const check = async (c: string) => {
    setKind("checking"); setLine(null);
    const a = await verify(c);
    if (!live.current) return;
    if (a.kind === "ok") { onDelivered(); return; }
    setKind(a.kind === "locked" ? "locked" : a.kind === "wrong" ? "wrong" : "other");
    setLine(a.kind === "other" ? a.message : LINES[a.kind]);
    if (a.kind !== "locked") setReset((n) => n + 1);
  };
  const shown = line ?? (notice ? switchedOn(codeLength) : null);

  return (
    <InkSheet label="Customer's code" onClose={onClose} testID="door-code">
      <InkSheetHead title="Customer's code" onClose={onClose} closeTestID="door-code-close" />
      <Text style={lead as TextStyle}>Ask the customer for the {codeWords(codeLength)} on their order screen. Order {short}</Text>
      <InkCodeBoxes length={codeLength} resetKey={reset} label="Customer's code"
        disabled={kind === "locked" || kind === "checking"} invalid={kind === "wrong" || kind === "locked"} onFull={(c) => void check(c)} />
      <Text accessibilityRole={line ? "alert" : undefined} style={(line || !notice ? s.line : s.notice) as TextStyle}>{shown ?? ""}</Text>
      {supportPhone ? (
        <Pressable style={s.call as ViewStyle} onPress={() => void Linking.openURL(`tel:${supportPhone}`)} accessibilityRole="link" testID="door-code-call">
          <Text style={s.callText as TextStyle}>Call GoServe</Text>
        </Pressable>
      ) : null}
    </InkSheet>
  );
}
