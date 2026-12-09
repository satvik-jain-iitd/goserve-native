// The saved rows of "Serving at": port of web origin/main:app/src/screens/DeliverToScreen.tsx (ac13c7ab), the "Saved addresses" card.
// Parity pass 1 (10 Dec 2026): web's numbers and icons, Day and Night.
// Owner rule over web: no distance under the row icon (the customer never sees km or metres). The one word that can stand
// there is web's "here" (story 1608), on the saved row the phone is at.
import React from "react";
import { Pressable, Text, View, type ViewStyle } from "react-native";
import { InkIcon, InkTag, inkType, useInk, type InkTokens } from "@goserve/ui-components";
import { hasPoint, splitMatch, type SavedAddress } from "../lib/addresses";

export type CardRow = { id: string; icon: React.ReactNode; caption?: string; title: string; sub: string; selected: boolean; label: string; dim?: boolean; onPress: () => void; menuLabel?: string; onMenu?: () => void };

/** The card's numbers (ui.css 723 to 740), so a test can hold them against web's measurements (state deliver-to at 62d2cf4). */
export const cardLayout = ({ color }: InkTokens) =>
  ({
    // .ui-saved-head: DM Mono 500 at 12 / 17.4, spacing 0.08 em, muted; 8 above the card
    head: { marginBottom: 8, ...inkType("mono", 500, 12, 17.4), letterSpacing: 0.96, color: color.textMuted },
    // .ui-saved-card: corners 16, the surface, no line
    card: { borderRadius: 16, backgroundColor: color.mdSurface, overflow: "hidden" },
    // .ui-saved-row: 14 and 16 inside; a 56 box, 12, the words, 12, a 32 menu; a 1 px line under every row but the last
    row: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 14, paddingHorizontal: 16 },
    rule: { borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    // .ui-chip-box: 56 x 56, corners 6, the surface variant; the icon 20 and a 14 line under it: "here", or empty
    chip: { width: 56, height: 56, borderRadius: 6, backgroundColor: color.mdSurfaceVariant, alignItems: "center", justifyContent: "center", gap: 2 },
    chipLine: { minHeight: 14, ...inkType("mono", 400, 11, 14), color: color.textMuted },
    main: { flex: 1, minWidth: 0, gap: 2 },
    titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    title: { flexShrink: 1, ...inkType("body", 600, 17, 20.4), color: color.mdOnSurface },
    sub: { ...inkType("body", 400, 14, 18.9), color: color.textMuted },
    menu: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
    // .ui-view-all: 48 high, 16 in from the card's sides, a 1 px line above; the action colour, 16 / 600; the arrow 18
    all: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 48, marginHorizontal: 16, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant },
    allText: { ...inkType("body", 600, 16, 23.2), color: color.mdPrimary },
  }) as const;

/** One card of rows under a small head, with "View all" as its last line. The recents use the same card. */
/** Words with the typed match drawn bold (web's <b>: the next weight up the font has, 600). */
export const Matched: React.FC<{ text: string; query?: string; bold: object }> = ({ text, query = "", bold }) => {
  const [a, m, b] = splitMatch(text, query.trim());
  return m ? <>{a}<Text style={bold}>{m}</Text>{b}</> : <>{text}</>;
};

export function AddressCard({ head, rows, onViewAll, viewAllLabel = "View all", query, testID }: { head: string; rows: CardRow[]; onViewAll?: () => void; viewAllLabel?: string; query?: string; testID?: string }) {
  const { tokens } = useInk();
  const s = cardLayout(tokens);
  return (
    <View testID={testID}>
      <Text style={s.head} accessibilityRole="header">{head}</Text>
      {rows.length > 0 && (
        <View style={s.card as ViewStyle}>
          {rows.map((r, i) => (
            <View key={r.id} style={[s.row as ViewStyle, i < rows.length - 1 && s.rule]}>
              <View style={s.chip as ViewStyle}>{r.icon}<Text style={s.chipLine}>{r.caption ?? ""}</Text></View>
              <Pressable style={s.main as ViewStyle} onPress={r.onPress} accessibilityRole="button" accessibilityLabel={r.label} testID={`row-${r.id}`}>
                <View style={s.titleRow as ViewStyle}>
                  <Text style={[s.title, r.dim && { color: tokens.color.textMuted }]} numberOfLines={1}><Matched text={r.title} query={query} bold={inkType("body", 600, 17, 20.4)} /></Text>
                  {r.selected && <InkTag label="Selected" />}
                </View>
                <Text style={s.sub} numberOfLines={2}><Matched text={r.sub} query={query} bold={inkType("body", 600, 14, 18.9)} /></Text>
              </Pressable>
              {r.onMenu ? (
                <Pressable style={s.menu as ViewStyle} onPress={r.onMenu} accessibilityRole="button" accessibilityLabel={r.menuLabel} hitSlop={6} testID={`menu-${r.id}`}>
                  <InkIcon name="dots" size={22} color={tokens.color.mdPrimary} />
                </Pressable>
              ) : null}
            </View>
          ))}
          {onViewAll && (
            <Pressable style={s.all as ViewStyle} onPress={onViewAll} accessibilityRole="button" accessibilityLabel={viewAllLabel}>
              <Text style={s.allText}>View all</Text>
              <InkIcon name="down" size={18} color={tokens.color.mdPrimary} />
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

/** The row's icon by its label, as web picks it; in the on-surface colour, 20 (web: .ui-saved-card .ui-chip-box). */
export const RowIcon: React.FC<{ label?: string; kind?: "clock" | "pin"; here?: boolean }> = ({ label = "", kind, here = false }) => {
  const { tokens } = useInk();
  const muted = false;
  const name = kind ?? (here ? "send" : /home|ghar|nani|house/i.test(label) ? "home" : /office|work|shop/i.test(label) ? "briefcase" : "pin");
  return <InkIcon name={name} size={20} color={muted ? tokens.color.textMuted : tokens.color.mdOnSurface} />;
};

export interface SavedAddressesListProps {
  head?: string;
  rows: SavedAddress[];
  pickedId: string | null;
  onSelect: (id: string) => void;
  onMenu: (a: SavedAddress) => void;
  onViewAll?: () => void;
  /** The row the phone is at (story 1608): its icon is web's arrow and "here" stands under it. */
  hereId?: string | null;
  /** The typed words: drawn bold where they match. */
  query?: string;
}

export function SavedAddressesList({ head = "Saved addresses", rows, pickedId, onSelect, onMenu, onViewAll, hereId = null, query }: SavedAddressesListProps) {
  return (
    <AddressCard
      query={query}
      testID="saved-addresses-list"
      head={head}
      onViewAll={onViewAll}
      rows={rows.map((a) => {
        const pinned = hasPoint(a);   // an old row with no pin cannot be picked; the tap sets its pin
        return {
          id: a.id, icon: <RowIcon label={a.label} here={a.id === hereId} />, caption: a.id === hereId ? "here" : "", title: a.label, sub: pinned ? a.address : "Set the pin", dim: !pinned, selected: a.id === pickedId,
          label: pinned ? `Serve at ${a.label}` : `${a.label} has no pin. Set the pin`,
          onPress: () => onSelect(a.id), menuLabel: `Edit or remove ${a.label}`, onMenu: () => onMenu(a),
        };
      })}
    />
  );
}

