// L2 (A2, pilot step 5 finding 4): the admin cancels with a picked reason, as the kitchen declines (DeclineReasonRows,
// A2-S20). Full-width rows (InkPayRow) from stopReasonsFor("admin") fill the words box, which can still be typed over.
// After the cancel works, the picked code is saved as a stop reason (A2-S16). The save never blocks the cancel.
import React from "react";
import { View, type ViewStyle } from "react-native";
import { InkPayRow, formLayout, useInk } from "@goserve/ui-components";
import { stopReasonsFor, type StopCode } from "@goserve/brain";
import { liveBrain } from "@goserve/api-client";

/** The words each row fills, as the customer reads them. Other fills nothing. */
export const CANCEL_WORDS: Readonly<Partial<Record<StopCode, string>>> = Object.freeze({
  customer_asked: "Cancelled as you asked.",
  kitchen_cannot_cook: "Sorry, the kitchen cannot make your order right now.",
  no_rider: "Sorry, no rider is free to bring your order right now.",
  not_a_real_order: "Cancelled: this was a test order.",
});

export function CancelReasonRows({ value, onPick }: { value: StopCode | null; onPick(code: StopCode, words: string): void }) {
  const { tokens } = useInk();
  const f = formLayout(tokens);
  return (
    <View style={[f.pay as ViewStyle, { marginBottom: 12 }]} accessibilityRole="radiogroup" accessibilityLabel="Why cancel">
      {stopReasonsFor("admin").map((r) => (
        <InkPayRow key={r.code} label={r.label} on={value === r.code} onPick={() => onPick(r.code, CANCEL_WORDS[r.code] ?? "")} testID={`cancel-why-${r.code}`} />
      ))}
    </View>
  );
}

/** Cancels first, as today; only when that worked, saves the picked code as the admin's (a failed save is dropped: never blocks). */
export async function cancelThenSave(
  cancel: () => Promise<string | null>, orderId: string, code: StopCode | null, words: string,
  save: typeof liveBrain.saveStopReason = liveBrain.saveStopReason,
): Promise<string | null> {
  const err = await cancel();
  if (!err && code) void save(orderId, "admin", code, code === "other" ? words : null).catch(() => null);
  return err;
}
