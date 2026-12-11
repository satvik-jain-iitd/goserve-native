// F6-S15: before the rider first goes online, one sheet says what the app keeps: the live place, sent every 10 seconds
// while online and deleted after 30 days. Going online waits for Go online here; Not now keeps the rider offline.
// WORDS ARE DRAFTS: the items come from packages/brain (KEEP_LIST_V1 notice texts, through noticeItems for "rider").
// They are draft, waits for the lawyer (docs/ai-plan/F6_lawyer_pack.md); none is written in this file.
// The caller decides "seen" (consentNoticeSeen for P3 and the notice version) and saves the yes (saveConsent, F6-S12).
import React from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkButton, InkSheet, InkSheetHead, inkType, sheetLayout, useInk } from "@goserve/ui-components";
import type { NoticeItem } from "@goserve/brain";

/** What RiderScreen is given: the items, whether this rider already said yes to this notice, and the save of the yes. */
export type PlaceNoticeGate = { items: NoticeItem[]; seen: boolean; onYes(): void };

/** Go online asks first only when a notice is passed and this rider has not said yes to it. */
export const askPlaceFirst = (p: PlaceNoticeGate | undefined): boolean => !!p && !p.seen;

export function PlaceNotice({ items, onYes, onLater, visible = true }: { items: NoticeItem[]; onYes(): void; onLater(): void; visible?: boolean }) {
  const { tokens } = useInk();
  const sheet = sheetLayout(tokens);
  const sub = { ...inkType("body", 400, 14, 20.3), color: tokens.color.textMuted };
  return (
    <InkSheet label="Before you go online" visible={visible} onClose={onLater} testID="place-notice">
      <InkSheetHead title="Before you go online" onClose={onLater} />
      <View style={{ gap: 12 }}>
        {items.map((i) => (
          <View key={i.what} style={{ gap: 2 }}>
            <Text style={sheet.lead as TextStyle}>{i.what}</Text>
            <Text style={sub as TextStyle}>{`${i.why} · ${i.howLong}`}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 8 } as ViewStyle}>   {/* rule 29: opposite answers side by side, forward on the right */}
        <InkButton variant="ghost" label="Not now" onPress={onLater} style={{ flex: 1, paddingHorizontal: 12 }} testID="place-later" />
        <InkButton label="Go online" onPress={onYes} style={{ flex: 1, paddingHorizontal: 12 }} testID="place-yes" />
      </View>
    </InkSheet>
  );
}
