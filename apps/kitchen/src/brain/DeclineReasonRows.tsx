// A2-S20: the kitchen declines with one tap on a reason. QA's pick (owner delegated, 12 Dec): five full-width rows
// (rule 4, the rider sheet's rows) that fill the words the customer reads; the words box stays and can be typed over,
// and the red Decline still needs 20 letters. After the decline works, the picked code is saved (A2-S16).
import React from "react";
import { View, type ViewStyle } from "react-native";
import { InkPayRow, formLayout, useInk } from "@goserve/ui-components";
import { stopReasonsFor, type StopCode } from "@goserve/brain";
import { liveBrain } from "@goserve/api-client";

/** The words each row fills, as the customer reads them (20 letters or more). Other fills nothing. */
export const DECLINE_WORDS: Readonly<Partial<Record<StopCode, string>>> = Object.freeze({
  dish_finished: "Sorry, a dish in your order is finished today.",
  too_busy: "Sorry, we have too many orders right now.",
  closing: "Sorry, our kitchen is closed or closing now.",
  kitchen_problem: "Sorry, we have a problem in the kitchen right now.",
});

export function DeclineReasonRows({ value, onPick }: { value: StopCode | null; onPick(code: StopCode, words: string): void }) {
  const { tokens } = useInk();
  const f = formLayout(tokens);
  return (
    <View style={[f.pay as ViewStyle, { marginBottom: 12 }]} accessibilityRole="radiogroup" accessibilityLabel="Why not">
      {stopReasonsFor("kitchen").map((r) => (
        <InkPayRow key={r.code} label={r.label} on={value === r.code} onPick={() => onPick(r.code, DECLINE_WORDS[r.code] ?? "")} testID={`why-${r.code}`} />
      ))}
    </View>
  );
}

/** Declines first, as today; only when that worked, saves the picked code (never blocks: the save gives null on a fail). */
export async function declineThenSave(
  decline: () => Promise<string | null>, orderId: string, code: StopCode | null, words: string,
  save: typeof liveBrain.saveStopReason = liveBrain.saveStopReason,
): Promise<string | null> {
  const err = await decline();
  if (!err && code) void save(orderId, "kitchen", code, code === "other" ? words : null);
  return err;
}
