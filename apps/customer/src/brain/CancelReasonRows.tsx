// A2-S18: the customer says why they cancelled, with one tap. QA's pick (12 Dec): one ask on the cancelled order, after the
// cancel, that can be skipped; the cancel sheet the owner approved is not changed. Four rows from stopReasonsFor("customer"),
// Other last (rows of MoneyNotCollectedSheet: InkPayRow, one pick). A tap saves it at once; Other asks for 1 to 200 letters
// and saves on Send; an empty box saves nothing. A failed save is quiet: the order is cancelled already.
import React, { useState } from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkField, InkInput, InkPayRow, InkSmallButton, useInk } from "@goserve/ui-components";
import { stopReasonsFor, type StopCode } from "@goserve/brain";
import { liveBrain } from "@goserve/api-client";
import { rateLayout } from "./RateCard";

type Save = typeof liveBrain.saveStopReason;
const MAX_WORDS = 200;

/** One save after the cancel. True when saved; false for Other with no words (nothing sent) or any failed save. */
export async function saveCancelReason(orderId: string, code: StopCode, words: string, save: Save = liveBrain.saveStopReason): Promise<boolean> {
  const kept = words.trim();
  if (code === "other" && !kept) return false;
  const r = await save(orderId, "customer", code, code === "other" ? kept.slice(0, MAX_WORDS) : null).catch(() => null);
  return r === true;
}

export function CancelReasonRows({ value, words, saved = false, onPick, onWords, onSend }: {
  value: StopCode | null; words: string; saved?: boolean; onPick(code: StopCode): void; onWords(w: string): void; onSend(): void;
}) {
  const { tokens } = useInk();
  const s = rateLayout(tokens);
  return (
    <View style={{ gap: 8 }} testID="cancel-why">
      <View style={[s.head as ViewStyle, { paddingHorizontal: 0 }]}>
        <Text accessibilityRole="header" style={s.h2 as TextStyle}>Why did you cancel?</Text>
        <Text accessibilityLiveRegion="polite" style={s.ok as TextStyle}>{saved ? "Saved ✓" : ""}</Text>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Why did you cancel?" style={{ gap: 8 }}>
        {stopReasonsFor("customer").map((r) => <InkPayRow key={r.code} label={r.label} on={value === r.code} onPick={() => onPick(r.code)} testID={`why-${r.code}`} />)}
      </View>
      {value === "other" && (
        <>
          <InkField label="Say why">
            <InkInput value={words} onChangeText={onWords} maxLength={MAX_WORDS} accessibilityLabel="Say why" testID="why-words" />
          </InkField>
          <InkSmallButton label="Send" ghost disabled={!words.trim()} onPress={onSend} testID="why-send" />
        </>
      )}
    </View>
  );
}

/** The live ask: holds the pick and saves it (a tap, or Send for Other). */
export function CancelReasonAsk({ orderId, save }: { orderId: string; save?: Save }) {
  const [value, setValue] = useState<StopCode | null>(null);
  const [words, setWords] = useState("");
  const [saved, setSaved] = useState(false);
  const send = (code: StopCode, w: string) => { void saveCancelReason(orderId, code, w, save).then(setSaved); };
  return (
    <CancelReasonRows value={value} words={words} saved={saved}
      onPick={(code) => { setValue(code); setSaved(false); if (code !== "other") send(code, ""); }}
      onWords={setWords} onSend={() => send("other", words)} />
  );
}
