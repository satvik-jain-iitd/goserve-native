// Native port of origin/main:app/src/screens/LocationOffSheet.tsx (story #1056, bug 1526/1530), parity pass 1 (state
// location-off at 62d2cf4). "Where to bring your food?" sheet. After a failed find (any cause), retry is the outline
// button and search is the filled, last one.
import React from "react";
import { Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkIcon, InkSheet, InkSheetButton, InkSheetTitle, inkType, useInk, type InkTokens } from "@goserve/ui-components";

import { locWords, type LocWhy, type SavedAddress as Row } from "../lib/addresses";

export type { LocWhy };
export type SavedAddress = Pick<Row, "id" | "label" | "address" | "pin" | "lat" | "lng">;

type Props = { list: SavedAddress[]; selectedId: string | null; why: LocWhy; busy: boolean; onFind: () => void; onPick: (a: SavedAddress) => void; onViewAll: () => void; onSearch: () => void; onClose: () => void };

/** Web's .ui-locoff-how, .ui-locoff-rows, .ui-locoff-row and .ui-locoff-all (ui.css 831 to 841), as a phone draws them. */
export const locOffLayout = ({ color }: InkTokens) =>
  ({
    // the line keeps two lines of room, so the sheet has one height for every cause
    how: { ...inkType("body", 400, 14, 20.3), minHeight: 40.6, color: color.textMuted },
    rows: { borderTopWidth: 1, borderTopColor: color.mdOutlineVariant },
    row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    home: { width: 28 },
    words: { flex: 1, gap: 2 },
    title: { ...inkType("body", 600, 16, 19.2), color: color.mdOnSurface },
    sub: { ...inkType("body", 400, 12, 17.4), color: color.textMuted },
    go: { width: 16, alignItems: "center" },
    goText: { ...inkType("body", 400, 16, 19.2), color: color.textMuted },
    all: { alignSelf: "flex-end", minHeight: 44, paddingVertical: 8, justifyContent: "center" },
    allText: { ...inkType("body", 700, 14, 20.3), color: color.mdPrimary },
  }) as const;

export default function LocationOffSheet({ list, selectedId, why, busy, onFind, onPick, onViewAll, onSearch, onClose }: Props) {
  const { tokens } = useInk();
  const s = locOffLayout(tokens);
  const failed = why !== "ask";
  const words = locWords(why, "pick a place");
  const line = `${words.title}. ${why === "still" || why === "again" ? words.sub : "Pick a place."}`;
  const find = (ghost: boolean, label: string) => <InkSheetButton variant={ghost ? "ghost" : "primary"} label={busy ? "Finding you…" : label} onPress={onFind} disabled={busy} testID="locoff-find" />;
  const search = (ghost: boolean) => <InkSheetButton variant={ghost ? "ghost" : "primary"} label="Search your area" onPress={onSearch} testID="locoff-search" />;

  return (
    <InkSheet label="Where to bring your food?" onClose={onClose} testID="location-off">
      <InkSheetTitle>Where to bring your food?</InkSheetTitle>
      <Text style={s.how as TextStyle} accessibilityLiveRegion="polite">{line}</Text>
      {list.length > 0 && (
        <>
          <View style={s.rows as ViewStyle}>
            {list.slice(0, 2).map((a) => {
              const pinned = a.lat !== null && a.lng !== null;
              const on = a.id === selectedId;
              return (
                <Pressable key={a.id} style={s.row as ViewStyle} onPress={() => onPick(a)} accessibilityRole="button" accessibilityState={{ selected: on }}
                  accessibilityLabel={pinned ? undefined : `${a.label} has no pin. Set the pin`}>
                  <View style={s.home}><InkIcon name="houseLine" size={20} color={tokens.color.mdPrimary} /></View>
                  <View style={s.words}>
                    <Text style={s.title as TextStyle}>{a.label}</Text>
                    <Text style={s.sub as TextStyle}>{pinned ? `${a.address} ${a.pin}` : "Set the pin"}</Text>
                  </View>
                  <View style={s.go as ViewStyle}>{on ? <InkIcon name="tick" size={16} color={tokens.color.mdPrimary} /> : <Text style={s.goText as TextStyle}>›</Text>}</View>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={onViewAll} style={s.all as ViewStyle} accessibilityRole="button"><Text style={s.allText as TextStyle}>View all</Text></Pressable>
        </>
      )}
      {failed ? find(true, "Try location again") : search(true)}
      {failed ? search(false) : find(false, "Use my current location")}
    </InkSheet>
  );
}
