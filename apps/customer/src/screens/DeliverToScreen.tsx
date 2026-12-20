// "Serving at": port of web origin/main:app/src/screens/DeliverToScreen.tsx (ac13c7ab).
// The saved addresses, a search that filters them, two ways to add one, the recents, and a small sheet to edit or remove (with Undo).
// Parity pass 1 (10 Dec 2026): web's header, search, cards, rows and colours, Day and Night (state deliver-to at 62d2cf4).
// Owner rules over web: no distance on any row; Remove is a risky action, so its words are red.
// The two add buttons sit side by side as two tiles, as web (owner decision D3, note 7a, 20 Dec).
// Typing filters the saved rows and the recents, and asks the map service for real places (lib/geo searchPlaces; web asks Ola first).
// A word with no saved match also offers "Add new address" with it.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, ScrollView, Modal, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkButton, InkHead, InkIcon, InkScrim, InkSearchBox, InkStatusBar, InkTag, inkType, ScrollCue, useInk, type InkTokens } from "@goserve/ui-components";
import { NEAR_M, goingBox, hereRow, lastUsed, matchRows, type LocWhy, type Recent, type SavedAddress, type Spot } from "../lib/addresses";
import { SavedAddressesList } from "../components/SavedAddressesList";
import { PlaceHits, RecentSearchesList } from "../components/RecentSearchesList";

export interface DeliverToScreenProps {
  focusSearch?: boolean;   // the cursor starts in the search
  list: SavedAddress[];
  selectedId: string | null;
  recents?: Recent[];
  recentId?: string | null;
  current?: string | null;   // the place is "Where you are now"; these are its words. null: a saved address, or no place
  why?: LocWhy | null;       // why the phone was not found (the box says the true line)
  finding?: boolean;         // a tap's find is running
  onBack?: () => void;       // none when there is no place at all; the arrow's space is kept
  onSelect: (id: string) => void;
  onRecent?: (r: Recent) => void;
  search?: (q: string) => Promise<Recent[] | null>;   // real places for the typed words; null: could not search
  onPlace?: (r: Recent) => void;                      // a found place was tapped
  onUseLocation: () => void;
  onAddNew: (words?: string) => void;
  onEditOnMap: (a: SavedAddress) => void;
  onRemove: (id: string) => void;
  /** The phone's last found place (story 1608): the saved row it is at carries "here" and comes first. */
  here?: Spot | null;
  /** How near counts as "here", in metres (web's setting address_near_m). */
  near?: number;
  /** Where the page opens. The app never sets it; tests and previews do (web's states deliver-all, deliver-removed, deliver-to-search). */
  start?: { query?: string; all?: boolean; gone?: { id: string; left: number }; places?: Recent[] };
}

const UNDO_S = 6;
const SHORT = 2;   // two rows, then View all

export function DeliverToScreen({ focusSearch, start, here = null, near = NEAR_M, list, selectedId, recents = [], recentId = null, current = null, why = null, finding = false, onBack, onSelect, onRecent, search, onPlace, onUseLocation, onAddNew, onEditOnMap, onRemove }: DeliverToScreenProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState(start?.query ?? "");
  const [menuFor, setMenuFor] = useState<SavedAddress | null>(null);
  const [all, setAll] = useState(start?.all ?? false);
  const [allRecent, setAllRecent] = useState(false);
  // A removed row leaves the list at once; the delete itself waits UNDO_S seconds so Undo can bring it back. Leaving the page does not lose it.
  const [gone, setGone] = useState<{ a: SavedAddress; left: number } | null>(() => {
    const g = start?.gone && list.find((a) => a.id === start.gone!.id);
    return g ? { a: g, left: start!.gone!.left } : null;
  });
  const goneRef = useRef(gone);
  goneRef.current = gone;
  const removeRef = useRef(onRemove);
  removeRef.current = onRemove;
  useEffect(() => {
    if (!gone) return;
    const id = setInterval(() => setGone((g) => (g ? { ...g, left: g.left - 1 } : g)), 1000);
    return () => clearInterval(id);
  }, [gone?.a.id]);
  useEffect(() => { if (gone && gone.left <= 0) { removeRef.current(gone.a.id); setGone(null); } }, [gone]);
  useEffect(() => () => { if (goneRef.current) removeRef.current(goneRef.current.a.id); }, []);
  const take = (a: SavedAddress) => { if (goneRef.current) removeRef.current(goneRef.current.a.id); setGone({ a, left: UNDO_S }); };

  const left = gone ? list.filter((a) => a.id !== gone.a.id) : list;
  // Story 1608: one row is "here" (the mark follows the phone). That row is first, then last used, as the list comes. The
  // order is set when the screen opens and when a tap on "Use current location" has found the phone; it does not jump
  // while the list is open (owner's rule 23).
  const hereId = here ? hereRow(left, here, near)?.id ?? null : null;
  const [first, setFirst] = useState(hereId);
  const [wasFinding, setWasFinding] = useState(finding);
  if (wasFinding !== finding) { setWasFinding(finding); if (!finding) setFirst(hereId); }
  if (first === null && hereId !== null) setFirst(hereId);   // found after the screen opened, nothing was here before, so nothing jumps away
  const rows = [...left.filter((a) => a.id === first), ...left.filter((a) => a.id !== first)];
  const picked = gone && gone.a.id === selectedId ? lastUsed(rows)?.id ?? null : selectedId;   // the row that takes over carries Selected while Undo is open
  const q = query.trim();
  const matches = matchRows(rows, q, (a) => `${a.label} ${a.address}`);
  const shown = !q && !all && matches.length > SHORT ? matches.slice(0, SHORT) : matches;
  const recentHits = matchRows(recents, q, (r) => `${r.name} ${r.address}`);
  const recentShown = !q && !allRecent && recentHits.length > SHORT ? recentHits.slice(0, SHORT) : recentHits;
  const going = goingBox(why, current);
  // Real places: three letters and a short pause ask the map service. An older answer never replaces a newer one.
  const [places, setPlaces] = useState<{ q: string; rows: Recent[] | null } | null>(start?.places ? { q: (start.query ?? "").trim(), rows: start.places } : null);
  const searchRef = useRef(search);
  searchRef.current = search;   // the caller may pass a new function each time; only new words ask again
  useEffect(() => {
    if (!searchRef.current || q.length < 3) return setPlaces(null);
    let live = true;
    const t = setTimeout(() => { void searchRef.current?.(q).then((rows) => { if (live) setPlaces({ q, rows }); }); }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const placeLine = !search || q.length < 3 ? null : !places || places.q !== q ? "Searching…" : places.rows === null ? "Could not search. Check your internet and try again." : places.rows.length === 0 ? "No place found for these words." : null;

  const { tokens } = useInk();
  const s = deliverLayout(tokens);
  return (
    <View style={s.screen as ViewStyle}>
      <InkStatusBar />
      <InkHead title="Serving at" meta={`${rows.length} saved`} onBack={onBack} testID="deliver-to-head" />

      {/* CR-0024: the list meets the page's foot; nothing while the row's sheet is open */}
      <ScrollCue testID="deliver-to-cue" off={!!menuFor}>{(cue) => (
      <ScrollView {...cue} contentContainerStyle={[s.scroll as ViewStyle, { paddingBottom: Math.max(insets.bottom, 0) + 24 + (gone ? 80 : 0) }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <InkSearchBox value={query} onChangeText={setQuery} onClear={() => setQuery("")} placeholder="Search an area or address" autoFocus={focusSearch} returnKeyType="search" testID="deliver-to-search-input" />

        {!q && (   // while the customer types only the results show
          // Web .ui-two-cards: two equal tiles in one row (owner D3, 20 Dec).
          <View style={s.adds as ViewStyle} testID="deliver-to-adds">
            <Pressable style={({ pressed }) => [s.card as ViewStyle, pressed && !finding && s.cardPressed]} disabled={finding} onPress={onUseLocation} accessibilityRole="button" accessibilityState={{ disabled: finding }} testID="use-current-location-button">
              <InkIcon name="locate" size={22} color={finding ? tokens.color.textMuted : tokens.color.mdPrimary} />
              <Text style={[s.cardText, finding && { color: tokens.color.textMuted }]}>{finding ? "Finding you…" : "Use current location"}</Text>
            </Pressable>
            <Pressable style={({ pressed }) => [s.card as ViewStyle, pressed && s.cardPressed]} onPress={() => onAddNew()} accessibilityRole="button" testID="add-new-address-button">
              <InkIcon name="plusBox" size={22} color={tokens.color.mdPrimary} />
              <Text style={s.cardText}>Add new address</Text>
            </Pressable>
          </View>
        )}

        {going && !q && (
          <View style={[s.going as ViewStyle, going.here && { borderColor: tokens.color.mdPrimary }]} accessibilityLabel="Serving at" testID="deliver-to-going">
            <View style={{ marginTop: 2 }}><InkIcon name={going.here ? "pin" : "locationOff"} size={20} color={tokens.color.mdPrimary} /></View>
            <View style={s.goingWords as ViewStyle}>
              <View style={s.goingTitle as ViewStyle}>
                <Text style={s.goingT} numberOfLines={1}>{going.title}</Text>
                {going.here && <InkTag label="Selected" />}
              </View>
              <Text style={s.goingSub} numberOfLines={1}>{going.sub}</Text>
            </View>
          </View>
        )}

        {rows.length === 0 && !q ? (
          <View style={s.empty as ViewStyle} accessibilityLabel="Saved addresses" testID="deliver-to-empty">
            <View style={s.emptyIcon as ViewStyle}><InkIcon name="pin" size={26} color={tokens.color.mdOnSurface} /></View>
            <Text style={s.emptyText}>No saved address yet</Text>
          </View>
        ) : (
          <>
            {(!q || matches.length > 0) && <SavedAddressesList
              head={q ? `Saved · ${matches.length} match` : "Saved addresses"}
              rows={shown} pickedId={going?.here ? null : picked}
              onSelect={onSelect} onMenu={setMenuFor} hereId={hereId} query={q}
              onViewAll={!q && !all && matches.length > SHORT ? () => setAll(true) : undefined}
            />}
            {!!q && matches.length === 0 && (
              <Pressable style={s.addRow as ViewStyle} onPress={() => onAddNew(q)} accessibilityRole="button" testID="add-typed-address-row">
                <View style={s.goingWords as ViewStyle}>
                  <Text style={s.goingT}>Add new address</Text>
                  <Text style={s.goingSub}>{q}</Text>
                </View>
                <Text style={s.go}>›</Text>
              </Pressable>
            )}
          </>
        )}

        {!!places?.rows?.length && <PlaceHits rows={places.rows} query={q} onSelect={(r) => onPlace?.(r)} />}
        {placeLine && <Text style={s.placeLine} accessibilityLiveRegion="polite">{placeLine}</Text>}
        <RecentSearchesList
          rows={recentShown} selectedId={going?.here ? null : recentId} onSelect={(r) => onRecent?.(r)} query={q}
          onViewAll={!q && !allRecent && recentHits.length > SHORT ? () => setAllRecent(true) : undefined}
        />
      </ScrollView>
      )}</ScrollCue>

      {gone && (
        <View style={[s.undo as ViewStyle, { bottom: 24 + insets.bottom }]} accessibilityLiveRegion="polite" accessibilityRole="alert" testID="deliver-to-undo">
          <Text style={s.undoText} numberOfLines={1}>{gone.a.label} removed</Text>
          <Text style={s.undoSec}>{gone.left} sec</Text>
          <Pressable onPress={() => setGone(null)} accessibilityRole="button" style={s.undoBtn as ViewStyle}><Text style={[s.undoBtnText, { color: tokens.theme === "night" ? tokens.color.mdBackground : tokens.color.lime }]}>Undo</Text></Pressable>
        </View>
      )}
      {menuFor && <MenuSheet a={menuFor} onClose={() => setMenuFor(null)} onEdit={() => { const a = menuFor; setMenuFor(null); onEditOnMap(a); }} onRemove={() => { const a = menuFor; setMenuFor(null); take(a); }} />}
    </View>
  );
}

/** The three-dot sheet of one saved row: Edit, Remove. The phone's Back closes it. Owner rule over web: Remove is risky, so it is red. */
export function MenuSheet({ a, onClose, onEdit, onRemove }: { a: SavedAddress; onClose: () => void; onEdit: () => void; onRemove: () => void }) {
  const { tokens } = useInk();
  const s = deliverLayout(tokens);
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable style={s.sheetBack as ViewStyle} onPress={onClose}>
        <InkScrim />
        <Pressable style={s.sheet as ViewStyle} onPress={() => {}} accessibilityViewIsModal accessibilityLabel={`${a.label}, edit or remove`}>
          <Text style={s.sheetH} accessibilityRole="header">{a.label}</Text>
          <InkButton variant="ghost" label="Edit" onPress={onEdit} testID="menu-edit" />
          <InkButton variant="ghost" label="Remove" onPress={onRemove} testID="menu-remove" style={{ borderColor: tokens.color.error }} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** The page's numbers (ui.css 718 to 749, 843 to 852), so a test can hold them against web's (state deliver-to at 62d2cf4). */
export const deliverLayout = ({ color, size, shadow, theme }: InkTokens) =>
  ({
    screen: { flex: 1, backgroundColor: color.mdBackground },
    // .ui-deliver-to: 16 at the top and the sides, 24 at the foot, 16 between parts
    scroll: { paddingTop: 16, paddingHorizontal: 16, gap: 16 },
    adds: { flexDirection: "row", gap: 12 },   // .ui-two-cards: two equal columns, 12 apart
    // .ui-card-btn: 14 inside, the icon 22 then 8 then the words (16 / 23.2, 600); a 1 px line, corners 6, the card colour
    // and its shadow; pressed: 6% of the ink over the card
    card: { flex: 1, minWidth: 0, alignItems: "flex-start", padding: 14, gap: 8, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.card, boxShadow: [...shadow.elev1] },
    cardPressed: { backgroundColor: theme === "night" ? "#28324b" : "#f1f2f1" },
    // story 1530: the label keeps two lines, so "Finding you…" and a two-line "Use current location" make the same tile
    cardText: { ...inkType("body", 600, 16, 23.2), minHeight: 2 * 23.2, color: color.mdOnSurface },
    // .ui-going: 14 inside, a 1 px line (the action colour when it is the place), corners 12, the surface; the icon in 24, 12
    going: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 12, backgroundColor: color.mdSurface },
    goingWords: { flex: 1, minWidth: 0, gap: 4 },
    goingTitle: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 24 },
    goingT: { flexShrink: 1, ...inkType("body", 600, 16, 20), color: color.mdOnSurface },
    goingSub: { ...inkType("body", 400, 14, 18.9), color: color.textMuted },
    // .ui-saved-empty: 40 inside at the top (after the page's 16 gap), a 56 round in the surface variant, 10, the words 20 / 24, 600
    empty: { alignItems: "center", gap: 10, paddingTop: 40, paddingHorizontal: 20 },
    emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: color.mdSurfaceVariant, alignItems: "center", justifyContent: "center" },
    emptyText: { ...inkType("body", 600, 20, 24), textAlign: "center", color: color.mdOnSurface },
    addRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    go: { ...inkType("body", 400, 22, 24), color: color.textMuted },
    placeLine: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    // .ui-undo-bar: 16 from the sides, 24 above the foot, 56 high, corners 12, the ink with the page's colour on it
    undo: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingLeft: 16, paddingRight: 8, borderRadius: 12, backgroundColor: color.mdOnBackground, boxShadow: [...shadow.elev2] },
    undoText: { flex: 1, ...inkType("body", 400, 15, 21.75), color: color.mdBackground },
    undoSec: { ...inkType("mono", 400, 11, 15.95), opacity: 0.8, color: color.mdBackground },
    undoBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: 16, borderRadius: size.radiusS },
    undoBtnText: { ...inkType("body", 600, 15, 21.75) },
    sheetBack: { flex: 1, justifyContent: "flex-end" },   // web's .ui-sheet-back: the glass and the 0.5 dim (InkScrim)
    sheet: { backgroundColor: color.card, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, paddingBottom: 32, gap: 12 },
    sheetH: { ...inkType("display", 800, 22, 24.2), color: color.mdOnSurface },
  }) as const;
