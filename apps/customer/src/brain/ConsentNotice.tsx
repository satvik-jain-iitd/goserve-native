// F6-S14: what GoServe keeps, and a yes or no for each optional use. Shown at the end of sign-in (with Continue) and in
// Account (no Continue). The needed uses (run and deliver the order) have no switch: there is no choice to ask.
// WORDS ARE DRAFTS: every line comes from packages/brain (KEEP_LIST_V1 notice texts and PURPOSES_V1 names, through
// noticeItems). They are draft, waits for the lawyer (docs/ai-plan/F6_lawyer_pack.md); none is written in this file.
// Switches are InkSwitch. A switch turn calls onToggle once; the caller saves the line (saveConsent, F6-S12).
import React from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkButton, InkSwitch, useInk } from "@goserve/ui-components";
import type { NoticeItem, Purpose, PurposeId } from "@goserve/brain";
import { accountLayout } from "../screens/AccountScreen";

/** One switch turn: the new answer is the opposite of what shows. */
export const turnConsent = (on: Partial<Record<PurposeId, boolean>>, p: PurposeId, onToggle: (p: PurposeId, given: boolean) => void) => onToggle(p, !on[p]);

export function ConsentNotice({ items, optional, on, onToggle, onDone }: {
  items: NoticeItem[]; optional: Purpose[]; on: Partial<Record<PurposeId, boolean>>; onToggle(p: PurposeId, given: boolean): void; onDone?(): void;
}) {
  const { tokens } = useInk();
  const s = accountLayout(tokens);
  return (
    <View style={{ gap: 12 }} testID="consent-notice">
      <View style={s.card as ViewStyle}>
        <View style={s.look as ViewStyle}><Text style={s.lookHead} accessibilityRole="header">What we keep</Text></View>
        {items.map((i) => (
          <View key={i.what} style={s.row as ViewStyle}>
            <View style={s.rowLabel as ViewStyle}>
              <Text style={s.rowText}>{i.what}</Text>
              <Text style={s.rowSub}>{`${i.why} · ${i.howLong}`}</Text>
            </View>
          </View>
        ))}
      </View>
      {optional.length > 0 && (
        <View style={s.card as ViewStyle}>
          <View style={s.look as ViewStyle}><Text style={s.lookHead} accessibilityRole="header">Your choices</Text></View>
          {optional.map((p) => (
            <View key={p.id} style={s.row as ViewStyle}>
              <View style={s.rowLabel as ViewStyle}><Text style={s.rowStrong}>{p.name}</Text></View>
              <InkSwitch testID={`consent-${p.id}`} label={p.name} value={!!on[p.id]} onValueChange={() => turnConsent(on, p.id, onToggle)} />
            </View>
          ))}
        </View>
      )}
      {onDone ? <InkButton testID="consent-done" label="Continue" onPress={onDone} /> : null}
    </View>
  );
}
