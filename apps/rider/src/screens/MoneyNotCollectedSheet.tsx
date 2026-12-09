// Port of GoServe web 62d2cf4:app/src/screens/MoneyNotCollectedSheet.tsx (story 1319, owner approved notpaid-frames). Data via props;
// the parent does the call and owns the error line. Four full-width rows, one pick; Other asks for words (1 to 200).
// Red Not collected on the left stays asleep (faded) until a reason is picked; Go back on the right (web and the owner rule agree).
// Parity pass 1 (state rider-money-not-collected): web's sheet, head with Close, pay rows 8 apart, the pair 20 under them.
import React, { useState } from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkButton, InkField, InkInput, InkPayRow, InkSheet, InkSheetHead, inkType, sheetLayout, useInk, type InkTokens } from "@goserve/ui-components";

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

/** Web's numbers (ui.css 1165, 624, 548 to 549, 233). */
export const moneyLayout = ({ color }: InkTokens) =>
  ({
    rows: { gap: 8 },
    acts: { flexDirection: "row", gap: 12, marginTop: 8 },   // .ui-sheet-acts: 20 above the pair (the sheet's 12 gap and 8 more); halves 12 apart
    half: { flex: 1, paddingHorizontal: 12 },
    err: { ...inkType("body", 600, 14, 20.3), color: color.mdError },
  }) as const;

export default function MoneyNotCollectedSheet({ short, amount, busy = false, error, onSubmit, onClose }: MoneyNotCollectedSheetProps) {
  const { tokens } = useInk();
  const m = moneyLayout(tokens);
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const words = note.trim();
  const ready = reason !== null && (reason !== "other" || (words.length >= 1 && words.length <= 200));
  const send = () => { if (ready && !busy) onSubmit(reason!, reason === "other" ? words : null); };

  return (
    <InkSheet label="Money not collected" onClose={onClose} testID="money-sheet">
      <InkSheetHead title="Money not collected" onClose={onClose} />
      <Text style={sheetLayout(tokens).lead as TextStyle}>Order {short} · {amount}. Why? Pick one.</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Why the money was not collected" style={m.rows as ViewStyle}>
        {REASONS.map(([key, label]) => <InkPayRow key={key} label={label} on={reason === key} onPick={() => setReason(key)} testID={`why-${key}`} />)}
      </View>
      {reason === "other" && (
        <InkField label="Say why">
          <InkInput value={note} onChangeText={setNote} maxLength={200} accessibilityLabel="Say why" />
        </InkField>
      )}
      {error ? <Text accessibilityRole="alert" style={m.err as TextStyle}>{error}</Text> : null}
      <View style={m.acts as ViewStyle}>
        <InkButton variant="danger" label="Not collected" onPress={send} disabled={!ready || busy} style={m.half} testID="not-collected" />
        <InkButton variant="ghost" label="Go back" onPress={onClose} style={m.half} testID="money-go-back" />
      </View>
    </InkSheet>
  );
}
