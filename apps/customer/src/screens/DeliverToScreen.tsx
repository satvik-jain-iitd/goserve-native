// "Serving at": port of web origin/main:app/src/screens/DeliverToScreen.tsx (ac13c7ab).
// The saved addresses, a search that filters them, two ways to add one, the recents, and a small sheet to edit or remove (with Undo).
// Owner rules over web: no distance on any row; the two add buttons are different options, so they stack full width (web: two cards side by side);
// Remove is a risky action, so its words are red.
// Typing filters the saved rows and the recents, and asks the map service for real places (lib/geo searchPlaces; web asks Ola first).
// A word with no saved match also offers "Add new address" with it.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Pressable, ScrollView, Modal, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, FontFamilies, Typography } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { goingBox, lastUsed, matchRows, type LocWhy, type Recent, type SavedAddress } from "../lib/addresses";
import { SavedAddressesList } from "../components/SavedAddressesList";
import { RecentSearchesList } from "../components/RecentSearchesList";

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
}

const UNDO_S = 6;
const SHORT = 2;   // two rows, then View all

export function DeliverToScreen({ focusSearch, list, selectedId, recents = [], recentId = null, current = null, why = null, finding = false, onBack, onSelect, onRecent, search, onPlace, onUseLocation, onAddNew, onEditOnMap, onRemove }: DeliverToScreenProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [menuFor, setMenuFor] = useState<SavedAddress | null>(null);
  const [all, setAll] = useState(false);
  const [allRecent, setAllRecent] = useState(false);
  // A removed row leaves the list at once; the delete itself waits UNDO_S seconds so Undo can bring it back. Leaving the page does not lose it.
  const [gone, setGone] = useState<{ a: SavedAddress; left: number } | null>(null);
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

  const rows = gone ? list.filter((a) => a.id !== gone.a.id) : list;
  const picked = gone && gone.a.id === selectedId ? lastUsed(rows)?.id ?? null : selectedId;   // the row that takes over carries Selected while Undo is open
  const q = query.trim();
  const matches = matchRows(rows, q, (a) => `${a.label} ${a.address}`);
  const shown = !q && !all && matches.length > SHORT ? matches.slice(0, SHORT) : matches;
  const recentHits = matchRows(recents, q, (r) => `${r.name} ${r.address}`);
  const recentShown = !q && !allRecent && recentHits.length > SHORT ? recentHits.slice(0, SHORT) : recentHits;
  const going = goingBox(why, current);
  // Real places: three letters and a short pause ask the map service. An older answer never replaces a newer one.
  const [places, setPlaces] = useState<{ q: string; rows: Recent[] | null } | null>(null);
  const searchRef = useRef(search);
  searchRef.current = search;   // the caller may pass a new function each time; only new words ask again
  useEffect(() => {
    if (!searchRef.current || q.length < 3) return setPlaces(null);
    let live = true;
    const t = setTimeout(() => { void searchRef.current?.(q).then((rows) => { if (live) setPlaces({ q, rows }); }); }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const placeLine = !search || q.length < 3 ? null : !places || places.q !== q ? "Searching…" : places.rows === null ? "Could not search. Check your internet and try again." : places.rows.length === 0 ? "No place found for these words." : null;

  return (
    <View style={s.screen}>
      <StatusBar style="dark" />
      <View style={[s.header, { paddingTop: Math.max(insets.top, 20) + Spacing.sm }]}>
        {onBack ? (
          <TouchableOpacity style={s.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} testID="deliver-to-back-button">
            <GoIcon.Back size={22} color={Palette.ink} />
          </TouchableOpacity>
        ) : <View style={s.back} />}
        <Text style={s.h1} accessibilityRole="header">Serving at</Text>
        <Text style={s.meta}>{rows.length} saved</Text>
      </View>

      <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: Math.max(insets.bottom, 20) + 88 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={[s.search, focused && s.searchOn]}>
          <GoIcon.Search size={20} color={Palette.forestGreen} />
          <TextInput
            style={s.searchInput} value={query} onChangeText={setQuery} autoFocus={focusSearch} autoCorrect={false} returnKeyType="search"
            placeholder="Search an area or address" placeholderTextColor={Palette.textMuted} accessibilityLabel="Search an area or address"
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} testID="deliver-to-search-input"
          />
          {query !== "" && (
            <TouchableOpacity onPress={() => setQuery("")} accessibilityRole="button" accessibilityLabel="Clear" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} testID="deliver-to-clear-button">
              <GoIcon.Close size={18} color={Palette.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {!q && (   // while the customer types only the results show
          <View style={s.adds}>
            <TouchableOpacity style={[s.addBtn, finding && s.off]} disabled={finding} onPress={onUseLocation} activeOpacity={0.8} accessibilityRole="button" testID="use-current-location-button">
              <GoIcon.Gps size={20} color={Palette.forestGreen} />
              <Text style={s.addText}>{finding ? "Finding you…" : "Use current location"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.addBtn} onPress={() => onAddNew()} activeOpacity={0.8} accessibilityRole="button" testID="add-new-address-button">
              <Text style={s.plus}>+</Text>
              <Text style={s.addText}>Add new address</Text>
            </TouchableOpacity>
          </View>
        )}

        {going && !q && (
          <View style={[s.going, going.here && s.goingHere]} accessibilityLabel="Serving at">
            <GoIcon.Pin size={20} color={going.here ? Palette.forestGreen : Palette.textMuted} />
            <View style={s.goingWords}>
              <View style={s.goingTitle}>
                <Text style={s.goingT}>{going.title}</Text>
                {going.here && <Text style={s.tag}>Selected</Text>}
              </View>
              <Text style={s.goingSub}>{going.sub}</Text>
            </View>
          </View>
        )}

        {rows.length === 0 && !q ? (
          <View style={s.empty} accessibilityLabel="Saved addresses">
            <View style={s.emptyIcon}><GoIcon.Pin size={26} color={Palette.forestGreen} /></View>
            <Text style={s.emptyText}>No saved address yet</Text>
          </View>
        ) : (
          <>
            {(!q || matches.length > 0) && <SavedAddressesList
              head={q ? `Saved · ${matches.length} match` : "Saved addresses"}
              rows={shown} pickedId={going?.here ? null : picked}
              onSelect={onSelect} onMenu={setMenuFor}
              onViewAll={!q && !all && matches.length > SHORT ? () => setAll(true) : undefined}
            />}
            {!!q && matches.length === 0 && (
              <TouchableOpacity style={s.addRow} onPress={() => onAddNew(q)} activeOpacity={0.8} accessibilityRole="button" testID="add-typed-address-row">
                <View style={s.goingWords}>
                  <Text style={s.goingT}>Add new address</Text>
                  <Text style={s.goingSub}>{q}</Text>
                </View>
                <GoIcon.ChevronRight size={20} color={Palette.textMuted} />
              </TouchableOpacity>
            )}
          </>
        )}

        {!!places?.rows?.length && <RecentSearchesList place head="Places" testID="place-hits-list" rows={places.rows} selectedId={null} onSelect={(r) => onPlace?.(r)} />}
        {placeLine && <Text style={s.placeLine} accessibilityLiveRegion="polite">{placeLine}</Text>}
        <RecentSearchesList
          rows={recentShown} selectedId={going?.here ? null : recentId} onSelect={(r) => onRecent?.(r)}
          onViewAll={!q && !allRecent && recentHits.length > SHORT ? () => setAllRecent(true) : undefined}
        />
      </ScrollView>

      {gone && (
        <View style={[s.undo, { bottom: Math.max(insets.bottom, 20) }]} accessibilityLiveRegion="polite">
          <Text style={s.undoText} numberOfLines={1}>{gone.a.label} removed</Text>
          <Text style={s.undoSec}>{gone.left} sec</Text>
          <TouchableOpacity onPress={() => setGone(null)} accessibilityRole="button" style={s.undoBtn}><Text style={s.undoBtnText}>Undo</Text></TouchableOpacity>
        </View>
      )}
      {menuFor && <MenuSheet a={menuFor} onClose={() => setMenuFor(null)} onEdit={() => { const a = menuFor; setMenuFor(null); onEditOnMap(a); }} onRemove={() => { const a = menuFor; setMenuFor(null); take(a); }} />}
    </View>
  );
}

/** The three-dot sheet of one saved row: Edit, Remove. The phone's Back closes it. */
export function MenuSheet({ a, onClose, onEdit, onRemove }: { a: SavedAddress; onClose: () => void; onEdit: () => void; onRemove: () => void }) {
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable style={s.sheetBack} onPress={onClose}>
        <Pressable style={s.sheet} onPress={() => {}} accessibilityViewIsModal accessibilityLabel={`${a.label}, edit or remove`}>
          <Text style={s.sheetH}>{a.label}</Text>
          <TouchableOpacity style={s.sheetBtn} onPress={onEdit} accessibilityRole="button"><Text style={s.sheetBtnText}>Edit</Text></TouchableOpacity>
          <TouchableOpacity style={[s.sheetBtn, s.sheetBtnRisk]} onPress={onRemove} accessibilityRole="button"><Text style={[s.sheetBtnText, s.risk]}>Remove</Text></TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  placeLine: { ...Typography.body, color: Palette.ink, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  screen: { flex: 1, backgroundColor: Palette.cream },
  header: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.base, paddingBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.hairline },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  h1: { flex: 1, ...Typography.title, color: Palette.ink },
  meta: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.textMuted },
  scroll: { paddingHorizontal: Spacing.base, paddingTop: Spacing.base },
  search: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, height: 52, paddingHorizontal: Spacing.md, backgroundColor: Palette.surface, borderWidth: 1.5, borderColor: Palette.outlineVariant, borderRadius: Radius.sm },
  searchOn: { borderColor: Palette.forestGreen },
  searchInput: { flex: 1, height: "100%", fontFamily: FontFamilies.body, fontSize: 16, color: Palette.ink, outlineWidth: 0 },
  adds: { gap: Spacing.sm, marginTop: Spacing.md },
  addBtn: { flexDirection: "row", alignItems: "center", gap: Spacing.md, minHeight: 52, paddingHorizontal: Spacing.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm },
  off: { opacity: 0.6 },
  plus: { width: 20, textAlign: "center", fontSize: 22, lineHeight: 24, color: Palette.forestGreen },
  addText: { fontFamily: FontFamilies.bodyBold, fontSize: 15, color: Palette.ink },
  going: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.md, marginTop: Spacing.md, padding: Spacing.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm },
  goingHere: { borderColor: Palette.forestGreen },
  goingWords: { flex: 1 },
  goingTitle: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: Spacing.sm },
  goingT: { fontFamily: FontFamilies.displayMedium, fontSize: 16, color: Palette.ink },
  goingSub: { fontFamily: FontFamilies.body, fontSize: 14, lineHeight: 19, color: Palette.textMuted, marginTop: 2 },
  tag: { fontFamily: FontFamilies.mono, fontSize: 11, color: Palette.statusReady, backgroundColor: Palette.statusReadyBg, borderRadius: Radius.xs, paddingHorizontal: 6, paddingVertical: 2, overflow: "hidden" },
  empty: { alignItems: "center", gap: Spacing.md, marginTop: Spacing.xl },
  emptyIcon: { width: 56, height: 56, borderRadius: Radius.sm, backgroundColor: Palette.accentLimeSoft, alignItems: "center", justifyContent: "center" },
  emptyText: { ...Typography.title, color: Palette.ink },
  addRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md, marginTop: Spacing.sm, padding: Spacing.md, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm },
  undo: { position: "absolute", left: Spacing.base, right: Spacing.base, flexDirection: "row", alignItems: "center", gap: Spacing.md, minHeight: 52, paddingHorizontal: Spacing.base, backgroundColor: Palette.ink, borderRadius: Radius.sm },
  undoText: { flex: 1, fontFamily: FontFamilies.body, fontSize: 15, color: Palette.white },
  undoSec: { fontFamily: FontFamilies.mono, fontSize: 13, color: Palette.accentLime },
  undoBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: Spacing.sm },
  undoBtnText: { fontFamily: FontFamilies.bodyBold, fontSize: 15, color: Palette.accentYellow },
  sheetBack: { flex: 1, backgroundColor: Palette.border, justifyContent: "flex-end" },
  sheet: { backgroundColor: Palette.surface, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md, padding: Spacing.lg, paddingBottom: Spacing.xl, gap: Spacing.md },
  sheetH: { ...Typography.title, color: Palette.ink },
  sheetBtn: { minHeight: 52, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Palette.forestGreen, alignItems: "center", justifyContent: "center" },
  sheetBtnRisk: { borderColor: Palette.error },
  sheetBtnText: { fontFamily: FontFamilies.bodyBold, fontSize: 16, color: Palette.forestGreen },
  risk: { color: Palette.error },
});
