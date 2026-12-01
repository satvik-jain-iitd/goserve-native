// Native port of origin/main:app/src/screens/LocationOffSheet.tsx (story #1056, bug 1526/1530).
// "Where to bring your food?" sheet. After a failed find (any cause), retry is the outline button and search is the filled, last one.
import React from "react";
import { Modal, View, Text, Pressable, StyleSheet } from "react-native";
import { Palette, Radius, Typography } from "@goserve/design-system";

export type LocWhy = "ask" | "denied" | "still" | "off" | "slow" | "none";
export type SavedAddress = { id: string; label: string; address: string; pin: string; lat: number | null; lng: number | null };

// Copied from web lib/locate.ts WORDS.
const WORDS: Record<LocWhy, [string, string]> = {
  ask: ["We can't see where you are right now", "Tap Use current location"],
  denied: ["Location is off or blocked", "Turn on location in your phone settings"],
  still: ["Still off or blocked", "Turn on location in your phone's settings"],
  off: ["Your phone's location is off", "Turn it on"],
  slow: ["Finding you is taking too long", "Try again"],
  none: ["We could not find where you are", "Try again"],
};

type Props = { list: SavedAddress[]; selectedId: string | null; why: LocWhy; busy: boolean; onFind: () => void; onPick: (a: SavedAddress) => void; onViewAll: () => void; onSearch: () => void; onClose: () => void };

export default function LocationOffSheet({ list, selectedId, why, busy, onFind, onPick, onViewAll, onSearch, onClose }: Props) {
  const failed = why !== "ask";
  const [title, sub] = WORDS[why];
  const line = `${title}. ${why === "still" ? `${sub}, or pick a place.` : "Pick a place."}`;

  const btn = (ghost: boolean, label: string, onPress: () => void, disabled = false) => (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={[s.btn, ghost ? s.ghost : s.filled, disabled && { opacity: 0.6 }]}>
      <Text style={[s.btnText, { color: ghost ? Palette.forestGreen : Palette.cream }]}>{label}</Text>
    </Pressable>
  );
  const find = (ghost: boolean, label: string) => btn(ghost, busy ? "Finding you…" : label, onFind, busy);
  const search = (ghost: boolean) => btn(ghost, "Search your area", onSearch);

  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable style={s.back} onPress={onClose}>
        <Pressable style={s.sheet} onPress={() => {}} accessibilityViewIsModal accessibilityLabel="Where to bring your food?">
          <Text style={s.h2}>Where to bring your food?</Text>
          <Text style={s.how} accessibilityLiveRegion="polite">{line}</Text>
          {list.length > 0 && (
            <>
              <View style={s.rows}>
                {list.slice(0, 2).map((a) => {
                  const pinned = a.lat !== null && a.lng !== null;
                  const on = a.id === selectedId;
                  return (
                    <Pressable key={a.id} style={s.row} onPress={() => onPick(a)} accessibilityState={{ selected: on }}
                      accessibilityLabel={pinned ? undefined : `${a.label} has no pin. Set the pin`}>
                      <Text style={s.icon}>⌂</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={s.rowTitle}>{a.label}</Text>
                        <Text style={s.rowSub} numberOfLines={1}>{pinned ? `${a.address} ${a.pin}` : "Set the pin"}</Text>
                      </View>
                      <Text style={[s.go, on && { color: Palette.forestGreen }]}>{on ? "✓" : "›"}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable onPress={onViewAll} style={s.all}><Text style={s.allText}>View all</Text></Pressable>
            </>
          )}
          {failed ? find(true, "Try location again") : search(true)}
          {failed ? search(false) : find(false, "Use my current location")}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet: { backgroundColor: Palette.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, paddingBottom: 32, gap: 12 },
  h2: { ...Typography.title, color: Palette.ink },
  how: { color: Palette.muted, fontSize: 15 },
  rows: { gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  icon: { fontSize: 20, color: Palette.ink, width: 24, textAlign: "center" },
  rowTitle: { ...Typography.headline, color: Palette.ink },
  rowSub: { color: Palette.muted, fontSize: 13 },
  go: { fontSize: 18, color: Palette.muted },
  all: { alignSelf: "flex-start", paddingVertical: 4 },
  allText: { color: Palette.forestGreen, fontWeight: "600" },
  btn: { minHeight: 52, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  filled: { backgroundColor: Palette.forestGreen },
  ghost: { borderWidth: 1.5, borderColor: Palette.forestGreen, backgroundColor: "transparent" },
  btnText: { fontSize: 16, fontWeight: "700" },
});
