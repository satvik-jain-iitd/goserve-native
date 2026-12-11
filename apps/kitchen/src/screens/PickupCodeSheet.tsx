// Port of web 62d2cf4:app/src/screens/PickupCodeSheet.tsx (story 1667, epic 1652, board k3code). The cook types the rider's code:
// 6 digits, 4 for an order made before story 1942. The last digit checks it; there is no button. Right: a tick, "Given to the
// rider", the sheet closes by itself. Wrong: boxes empty and red, one red line. The lines are the owner-approved words.
// Web runs the check inside the sheet (kitchenHandover). Here the parent runs it and passes the result kind and line, so each
// state can be drawn and tested. Parity pass 1 (state kitchen-enter-code), from web's numbers as a phone draws them.
import React, { useEffect } from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { PackPhotoStep, type PackPhotoStepProps } from "../brain/PackPhotoStep";
import { InkCodeBoxes, InkSheet, InkSheetHead, inkType, sheetLayout, useInk, type InkTokens } from "@goserve/ui-components";

export const LINES = {
  wrong: "That code does not match this order. Ask the rider to read it again.",
  locked: "Too many wrong codes. This code is locked. Ask your admin to hand this order over.",
  net: "We could not check the code. Check your internet and type it again.",
  off: "The hand-over code is switched off now. The rider can tap Picked up, as before.",
} as const;

export type PickupKind = "idle" | "checking" | "wrong" | "locked" | "other" | "done";
/** What a check answers, as web's kitchenHandover does. */
export type PickupAnswer = { kind: "ok" } | { kind: keyof typeof LINES } | { kind: "other"; message: string };

/** The words follow the boxes: "6 digit code" for a new order, "4 digit code" for one made before (web's codeWords). */
export const codeWords = (len: number) => `${len} digit code`;

export interface PickupCodeSheetProps {
  ticket: string;
  short: string;
  kind: PickupKind;
  line?: string | null;
  resetKey?: number;
  /** 6; 4 for an order made before story 1942. ponytail: web reads it per order (useCodeLength); the mock has no such field, so 6. */
  codeLength?: number;
  onFull: (code: string) => void;
  onClose: () => void;
  /** 12-S13: the packed-bag photo step, under the code. Left out: no step (mode off by default, pack_photo@2). */
  photo?: PackPhotoStepProps;
}

/** Web's numbers for this sheet (ui.css 628, 233, 1152 to 1155). */
export const pickupLayout = ({ color }: InkTokens) =>
  ({
    // .ui-field-error.ui-code-line: 14 / 600 in the error colour; two lines kept free, so a line that appears moves nothing
    line: { minHeight: 39.2, ...inkType("body", 600, 14, 19.6), color: color.mdError },
    // .ui-done-row: a 44 round tick in the brand colour, 12 from the words
    doneRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    tick: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.mdPrimary, alignItems: "center", justifyContent: "center" },
    doneB: { ...inkType("body", 700, 16, 23.2), color: color.mdOnSurface },
    doneP: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
  }) as const;

export function PickupCodeSheet({ ticket, short, kind, line, resetKey = 0, codeLength = 6, onFull, onClose, photo }: PickupCodeSheetProps) {
  const { tokens } = useInk();
  const s = pickupLayout(tokens);
  const lead = sheetLayout(tokens).lead;
  useEffect(() => { if (kind !== "done") return; const t = setTimeout(onClose, 1500); return () => clearTimeout(t); }, [kind, onClose]);

  if (kind === "done") return (
    <InkSheet label="Handed over" onClose={onClose} testID="pickup-done">
      <InkSheetHead title="Handed over" onClose={onClose} />
      <View accessibilityRole="summary" style={s.doneRow as ViewStyle}>
        <View style={s.tick as ViewStyle} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={tokens.color.mdOnPrimary} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M5 12l5 5 9-10" /></Svg>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.doneB as TextStyle}>Given to the rider</Text>
          <Text style={s.doneP as TextStyle}>Order {short} is on the way.</Text>
        </View>
      </View>
    </InkSheet>
  );

  return (
    <InkSheet label="Rider's code" onClose={onClose} testID="pickup-code">
      <InkSheetHead title="Rider's code" onClose={onClose} closeTestID="pickup-close" />
      <Text style={lead as TextStyle}>Ask the rider for the {codeWords(codeLength)}. Order {short} · {ticket}</Text>
      <InkCodeBoxes length={codeLength} resetKey={resetKey} label="Rider's code"
        disabled={kind === "locked" || kind === "checking"} invalid={kind === "wrong" || kind === "locked"} onFull={onFull} />
      <Text accessibilityRole={line ? "alert" : undefined} style={s.line as TextStyle}>{line ?? ""}</Text>
      {photo ? <PackPhotoStep {...photo} /> : null}
    </InkSheet>
  );
}
