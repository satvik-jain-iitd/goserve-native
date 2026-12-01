// The saved rows of "Serving at": port of web origin/main:app/src/screens/DeliverToScreen.tsx (ac13c7ab), the "Saved addresses" card.
// Owner rule over web: no distance under the row icon (the customer never sees km or metres). The "here" mark needs the phone's place and is not ported.
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { hasPoint, type SavedAddress } from "../lib/addresses";

export type CardRow = { id: string; icon: React.ReactNode; title: string; sub: string; selected: boolean; label: string; dim?: boolean; onPress: () => void; menuLabel?: string; onMenu?: () => void };

/** One white card of rows under a small head, with "View all" as its last line. The recents use the same card. */
export function AddressCard({ head, rows, onViewAll, viewAllLabel = "View all", testID }: { head: string; rows: CardRow[]; onViewAll?: () => void; viewAllLabel?: string; testID?: string }) {
  return (
    <View style={s.section} testID={testID}>
      <Text style={s.head} accessibilityRole="header">{head}</Text>
      {rows.length > 0 && (
        <View style={s.card}>
          {rows.map((r, i) => (
            <View key={r.id} style={[s.row, i > 0 && s.rule]}>
              <View style={s.chip}>{r.icon}</View>
              <TouchableOpacity style={s.main} onPress={r.onPress} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={r.label} testID={`row-${r.id}`}>
                <View style={s.titleRow}>
                  <Text style={s.title} numberOfLines={1}>{r.title}</Text>
                  {r.selected && <Text style={s.tag}>Selected</Text>}
                </View>
                <Text style={[s.sub, r.dim && s.subDim]} numberOfLines={2}>{r.sub}</Text>
              </TouchableOpacity>
              {r.onMenu && (
                <TouchableOpacity style={s.menu} onPress={r.onMenu} accessibilityRole="button" accessibilityLabel={r.menuLabel} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} testID={`menu-${r.id}`}>
                  <Text style={s.dots}>⋮</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
          {onViewAll && (
            <TouchableOpacity style={[s.all, s.rule]} onPress={onViewAll} accessibilityRole="button" accessibilityLabel={viewAllLabel}>
              <Text style={s.allText}>View all</Text>
              <GoIcon.ChevronDown size={18} color={Palette.forestGreen} />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const iconFor = (label: string) => {
  const Icon = /home|ghar|nani|house/i.test(label) ? GoIcon.Home : /office|work|shop/i.test(label) ? GoIcon.Briefcase : GoIcon.Pin;
  return <Icon size={20} color={Palette.forestGreen} />;
};

export interface SavedAddressesListProps {
  head?: string;
  rows: SavedAddress[];
  pickedId: string | null;
  onSelect: (id: string) => void;
  onMenu: (a: SavedAddress) => void;
  onViewAll?: () => void;
}

export function SavedAddressesList({ head = "Saved addresses", rows, pickedId, onSelect, onMenu, onViewAll }: SavedAddressesListProps) {
  return (
    <AddressCard
      testID="saved-addresses-list"
      head={head}
      onViewAll={onViewAll}
      rows={rows.map((a) => {
        const pinned = hasPoint(a);   // an old row with no pin cannot be picked; the tap sets its pin
        return {
          id: a.id, icon: iconFor(a.label), title: a.label, sub: pinned ? a.address : "Set the pin", dim: !pinned, selected: a.id === pickedId,
          label: pinned ? `Serve at ${a.label}` : `${a.label} has no pin. Set the pin`,
          onPress: () => onSelect(a.id), menuLabel: `Edit or remove ${a.label}`, onMenu: () => onMenu(a),
        };
      })}
    />
  );
}

const s = StyleSheet.create({
  section: { width: "100%", marginTop: Spacing.base },
  head: { fontFamily: FontFamilies.mono, fontSize: 12, letterSpacing: 0.4, color: Palette.textMuted, marginBottom: Spacing.sm },
  card: { backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: Spacing.md, paddingHorizontal: Spacing.md, gap: Spacing.md },
  rule: { borderTopWidth: 1, borderTopColor: Palette.hairline },
  chip: { width: 40, height: 40, borderRadius: Radius.sm, backgroundColor: Palette.surfaceVariant, alignItems: "center", justifyContent: "center" },
  main: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginBottom: 2 },
  title: { flexShrink: 1, fontFamily: FontFamilies.displayMedium, fontSize: 16, color: Palette.ink },
  tag: { fontFamily: FontFamilies.mono, fontSize: 11, color: Palette.statusReady, backgroundColor: Palette.statusReadyBg, borderRadius: Radius.xs, paddingHorizontal: 6, paddingVertical: 2, overflow: "hidden" },
  sub: { fontFamily: FontFamilies.body, fontSize: 14, lineHeight: 19, color: Palette.textMuted },
  subDim: { color: Palette.earthMid },
  menu: { width: 32, height: 40, alignItems: "center", justifyContent: "center" },
  dots: { fontSize: 20, color: Palette.textMuted },
  all: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: Spacing.xs, minHeight: 44 },
  allText: { fontFamily: FontFamilies.bodyBold, fontSize: 14, color: Palette.forestGreen },
});
