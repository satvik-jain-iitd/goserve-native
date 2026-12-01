// The pin map and its address details: port of web origin/main:app/src/screens/PinMapScreen.tsx (ac13c7ab).
// Step "pin": the map, the pin, the search bar and the card. Step "details": the sheet with the words the rider needs, and the save.
// Owner rules over web: no distance on the served strip; "Save as" is one joined bar; a tapped field's border turns green (no ring);
// the reason line keeps its space so Save never jumps; the Save button rides on top of the keyboard.
// Not ported: the kitchen plates on the map, the kitchen admin's own pin mode, the brown dot of the phone, the "Invite the founders here" button
// (a place no kitchen serves goes to the caller's onUnserved, which shows NoKitchen), the busy and "We could not check this place" states
// (the served check is local here, it cannot fail or wait).
import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, StyleSheet, TouchableOpacity, KeyboardAvoidingView, ScrollView, Platform, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, FontFamilies, Elevation, Typography } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { placeIsServed } from "@goserve/shared-utils";
import { CenterPinDropper } from "../components/CenterPinDropper";
import { MapAddressSheet } from "../components/MapAddressSheet";
import { LeafletMap } from "../components/LeafletMap";
import { reverseAddress } from "../lib/geo";
import { HUB, addressText, boxOf, cardWords, currentPlace, detailsReason, isPin, locLine, locWhy, lookAt, type Looked, type Place, type Saved, type SavedAddress } from "../lib/addresses";

export type PinPick = { at: Place; words: Looked | null };
export interface PinMapScreenProps {
  center?: Place;            // where the pin starts; the kitchen's own place when nothing better is known
  kicker?: string;           // "Editing Home"
  confirmLabel?: string;
  edit?: Pick<SavedAddress, "label" | "address" | "house" | "landmark">;   // the saved row being changed; the details open filled with it
  recent?: boolean;          // the place came from search: Confirm makes a recent, the details ask no name
  onBack: () => void;
  onSearch: (at: Place) => void;
  onSave: (a: Saved) => void;
  onUnserved?: (words: string, at: Place) => void;   // no kitchen serves the pin; not used when editing
  lookup?: (p: Place) => Looked | null;                // words known with no call (the kitchen's own point)
  reverse?: (p: Place) => Promise<Looked | null>;     // the map service's words for a point
  locate?: () => Promise<Place>;
}

export function PinMapScreen({ center = HUB, kicker, confirmLabel = "Confirm & proceed", edit, recent, onBack, onSearch, onSave, onUnserved, lookup = lookAt, reverse = reverseAddress, locate = currentPlace }: PinMapScreenProps) {
  const insets = useSafeAreaInsets();
  const [point, setPoint] = useState<Place>(center);
  const [isDragging, setIsDragging] = useState(false);
  const [moved, setMoved] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [pick, setPick] = useState<PinPick | null>(edit ? { at: center, words: lookup(center) } : null);   // Edit opens the filled sheet; the map's own step shows only on Change
  const draft = useRef<Draft | null>(null);   // what was typed on the sheet, kept across Change and back
  const served = placeIsServed({ latitude: point.lat, longitude: point.lng });

  // The words under the pin come from the map service after the map rests. Until they come the card keeps the last words and Confirm waits.
  const [found, setFound] = useState<{ at: Place; words: Looked } | null>(null);
  const [reading, setReading] = useState(false);
  const words = found?.words ?? lookup(point);
  useEffect(() => {
    let live = true;
    setReading(true);
    void reverse(point).then((w) => { if (!live) return; setReading(false); setFound(w ? { at: point, words: w } : null); });
    return () => { live = false; };
  }, [point.lat, point.lng]);

  const toPhone = async () => {
    setNote(null);
    try { setPoint(await locate()); } catch (e) { setNote(locLine(locWhy(e), "move the map to your place")); }
  };
  const confirm = () => {
    if (reading) return;   // the words of this pin are still on their way
    if (!served && !edit && onUnserved) return onUnserved(words?.address ?? "Pin on the map", point);
    setPick({ at: point, words });
  };

  const name = cardWords(words?.address ?? null);
  const was = edit ? boxOf(edit, words?.address ?? "") : null;   // Editing shows the saved box and landmark in front of the words of the pin
  const editLine = was ? [was.house, was.landmark ? `near ${was.landmark}` : ""].filter(Boolean).join(", ") : "";
  const rest = editLine ? [editLine, name.rest].filter(Boolean).join(" · ") : name.rest;

  return (
    <View style={s.root} testID="pin-map-screen" accessibilityLabel="Pin map">
      <View style={s.map} testID="map-surface" accessibilityLabel="Map" pointerEvents={pick ? "none" : "auto"}>
        <LeafletMap center={point} onStart={() => { setIsDragging(true); setMoved(true); }} onMove={(at) => { setIsDragging(false); setPoint(at); }} />
      </View>
      <Text style={[s.credit, { top: insets.top + Spacing.md + 48 }]} pointerEvents="none">© OpenStreetMap</Text>
      <CenterPinDropper isDragging={isDragging} style={pick ? s.pinUp : undefined} />
      {!moved && !pick && (
        <View style={s.hint} pointerEvents="none" accessibilityLiveRegion="polite">
          <Text style={s.hintText}>Move the map to set the pin</Text>
        </View>
      )}
      <View style={[s.top, { top: insets.top + Spacing.md }]} pointerEvents="box-none">
        <TouchableOpacity style={s.back} onPress={onBack} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Back" testID="pin-map-back-btn">
          <GoIcon.Back size={22} color={Palette.ink} />
        </TouchableOpacity>
        {!pick && (
          <TouchableOpacity style={s.search} onPress={() => onSearch(point)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Search an area or address" testID="pin-map-search-btn">
            <GoIcon.Search size={20} color={Palette.forestGreen} />
            <Text style={s.searchText} numberOfLines={1}>Search an area or address</Text>
          </TouchableOpacity>
        )}
      </View>
      {!pick && (
        <MapAddressSheet name={name.name} rest={rest} kicker={kicker} failed={!words} note={note} served={served} confirmLabel={confirmLabel} onConfirm={confirm} onCurrentLocation={() => void toPhone()} />
      )}
      {pick && (
        <KeyboardAvoidingView style={s.kav} behavior={Platform.OS === "ios" ? "padding" : "height"} pointerEvents="box-none">
          <DetailsSheet pick={pick} edit={edit} recent={recent && !edit} draft={draft.current} onDraft={(d) => { draft.current = d; }} onChange={() => setPick(null)} onSave={onSave} bottom={insets.bottom} />
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const CHIPS = ["Home", "Office", "Other"] as const;
type Chip = (typeof CHIPS)[number];
type Draft = { house: string; landmark: string; chip: Chip; custom: string; area: string; pinText: string };

/** A pick between two or three things: one joined rectangular bar (owner rule 26). */
function JoinedBar({ label, options, value, onPick }: { label: string; options: readonly Chip[]; value: Chip; onPick: (v: Chip) => void }) {
  return (
    <View style={s.bar} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o, i) => (
        <TouchableOpacity key={o} style={[s.barItem, i > 0 && s.barRule, o === value && s.barOn]} onPress={() => onPick(o)} activeOpacity={0.85} accessibilityRole="radio" accessibilityState={{ selected: o === value }} testID={`save-as-${o}`}>
          <Text style={[s.barText, o === value && s.barTextOn]}>{o}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

/** One labelled box. Tapped: its own border turns the brand colour; its size and its text do not move. It has the sheet's colour. */
function Field({ label, ...input }: { label: string } & TextInputProps) {
  const [on, setOn] = useState(false);
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={Palette.textMuted} {...input} onFocus={() => setOn(true)} onBlur={() => setOn(false)} style={[s.input, on && s.inputOn]} />
    </View>
  );
}

/** The words the rider needs, and the save (web DetailsSheet, board C7-PinDetails). The pin's exact place is the one the map rested on. */
export function DetailsSheet({ pick, edit, recent, draft, onDraft, onChange, onSave, bottom = 0 }: {
  pick: PinPick; recent?: boolean; edit?: PinMapScreenProps["edit"]; draft?: Draft | null; onDraft?: (d: Draft) => void; onChange: () => void; onSave: (a: Saved) => void; bottom?: number;
}) {
  const found = (pick.words?.address ?? "").trim();
  const was = edit ? boxOf(edit, found) : { house: "", landmark: "" };
  const known = edit ? edit.label === "Home" || edit.label === "Office" : true;
  const [d, setD] = useState<Draft>(draft ?? { house: was.house, landmark: was.landmark, chip: edit ? (known ? (edit.label as Chip) : "Other") : "Home", custom: edit && !known ? edit.label : "", area: "", pinText: "" });
  const set = (part: Partial<Draft>) => { const next = { ...d, ...part }; setD(next); onDraft?.(next); };
  const needArea = found === "";
  const needPin = !isPin(pick.words?.pin ?? "");
  const name = cardWords(found || null);
  const label = d.chip === "Other" ? d.custom.trim() : d.chip;
  const pin = needPin ? d.pinText.trim() : pick.words?.pin ?? "";
  const reason = detailsReason({ house: d.house, label, area: d.area, pin, needArea, recent });   // Save stays asleep until it can work
  const save = () => { if (!reason) onSave({ pin, address: addressText(d.house, d.landmark, needArea ? d.area : found), label, from: pick.at, house: d.house.trim(), landmark: d.landmark.trim(), area: needArea ? d.area.trim() : "", pinTyped: needPin }); };
  const title = edit ? "Edit address" : "Address details";
  return (
    <View style={[s.sheet, { paddingBottom: Math.max(bottom, Spacing.base) }]} accessibilityViewIsModal accessibilityLabel={title} testID="address-details-sheet">
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.sheetBody}>
        <Text style={s.sheetH} accessibilityRole="header">{title}</Text>
        <View style={s.where}>
          <GoIcon.Pin size={22} color={Palette.forestGreen} />
          <View style={s.whereWords}>
            <Text style={s.whereName}>{name.name}</Text>
            {!!name.rest && <Text style={s.whereRest}>{name.rest}</Text>}
          </View>
          <TouchableOpacity style={s.change} onPress={onChange} accessibilityRole="button" testID="details-change-btn"><Text style={s.changeText}>Change</Text></TouchableOpacity>
        </View>
        {needArea && <Field label="Area or street" maxLength={200} value={d.area} onChangeText={(area) => set({ area })} testID="pd-area" />}
        {needPin && <Field label="Pin code" keyboardType="number-pad" maxLength={6} placeholder="e.g. 123456" value={d.pinText} onChangeText={(t) => set({ pinText: t.trim() })} testID="pd-pin" />}
        <Field label="House, street, colony, ward" placeholder="e.g. Flat 4, Green Park" maxLength={120} value={d.house} onChangeText={(house) => set({ house })} testID="pd-house" />
        <Field label="Landmark (optional)" placeholder="e.g. near the park gate" maxLength={120} value={d.landmark} onChangeText={(landmark) => set({ landmark })} testID="pd-landmark" />
        {!recent && (
          <View style={s.field}>
            <Text style={s.kicker}>Save as</Text>
            <JoinedBar label="Save as" options={CHIPS} value={d.chip} onPick={(chip) => set({ chip })} />
          </View>
        )}
        {!recent && d.chip === "Other" && <Field label="Name this place" maxLength={30} value={d.custom} onChangeText={(custom) => set({ custom })} testID="pd-name" />}
      </ScrollView>
      <Text style={s.reason} accessibilityLiveRegion="polite">{reason ?? " "}</Text>
      <TouchableOpacity style={[s.save, !!reason && s.saveOff]} disabled={!!reason} onPress={save} activeOpacity={0.85} accessibilityRole="button" accessibilityState={{ disabled: !!reason }} testID="details-save-btn">
        <Text style={s.saveText}>{edit ? "Save changes" : recent ? "Deliver here" : "Save address"}</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.cream },
  credit: { position: "absolute", right: Spacing.md, fontSize: 10, color: Palette.ink, backgroundColor: Palette.surface, paddingHorizontal: 4, borderRadius: 2, overflow: "hidden" },
  map: { ...StyleSheet.absoluteFill, backgroundColor: Palette.cream, overflow: "hidden" },
  pinUp: { top: "18%" },   // the sheet covers the lower part; the pin stays in view above it
  hint: { position: "absolute", top: "36%", left: 0, right: 0, alignItems: "center", zIndex: 10 },
  hintText: { backgroundColor: Palette.ink, color: Palette.white, fontFamily: FontFamilies.bodyBold, fontSize: 13, paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.xs, overflow: "hidden" },
  top: { position: "absolute", left: Spacing.base, right: Spacing.base, flexDirection: "row", alignItems: "center", gap: Spacing.sm, zIndex: 20 },
  back: { width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.outlineVariant, alignItems: "center", justifyContent: "center", ...Elevation.card },
  search: { flex: 1, height: 44, borderRadius: Radius.sm, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.outlineVariant, flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.md, ...Elevation.card },
  searchText: { flex: 1, fontFamily: FontFamilies.body, fontSize: 15, color: Palette.textMuted },
  kav: { ...StyleSheet.absoluteFill, justifyContent: "flex-end", zIndex: 800 },
  sheet: { maxHeight: "78%", backgroundColor: Palette.surface, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md, paddingHorizontal: Spacing.base, paddingTop: Spacing.base, ...Elevation.modal },
  sheetBody: { gap: Spacing.md, paddingBottom: Spacing.sm },
  sheetH: { ...Typography.title, color: Palette.ink },
  where: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.sm, backgroundColor: Palette.surfaceVariant },
  whereWords: { flex: 1 },
  whereName: { fontFamily: FontFamilies.bodyBold, fontSize: 15, color: Palette.ink },
  whereRest: { fontFamily: FontFamilies.body, fontSize: 13, lineHeight: 18, color: Palette.textMuted },
  change: { minHeight: 36, paddingHorizontal: Spacing.md, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Palette.forestGreen, alignItems: "center", justifyContent: "center" },
  changeText: { fontFamily: FontFamilies.bodyBold, fontSize: 14, color: Palette.forestGreen },
  field: { gap: Spacing.xs },
  label: { fontFamily: FontFamilies.bodyMedium, fontSize: 14, color: Palette.ink },
  kicker: { fontFamily: FontFamilies.mono, fontSize: 12, letterSpacing: 0.4, color: Palette.textMuted },
  input: { height: 48, paddingHorizontal: Spacing.md, borderWidth: 1.5, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, backgroundColor: Palette.surface, fontFamily: FontFamilies.body, fontSize: 16, color: Palette.ink, outlineWidth: 0 },
  inputOn: { borderColor: Palette.forestGreen },
  bar: { flexDirection: "row", height: 48, borderWidth: 1.5, borderColor: Palette.forestGreen, borderRadius: Radius.sm, overflow: "hidden" },
  barItem: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Palette.surface },
  barRule: { borderLeftWidth: 1.5, borderLeftColor: Palette.forestGreen },
  barOn: { backgroundColor: Palette.forestGreen },
  barText: { fontFamily: FontFamilies.bodyBold, fontSize: 15, color: Palette.forestGreen },
  barTextOn: { color: Palette.onPrimary },
  reason: { minHeight: 20, marginTop: Spacing.sm, fontFamily: FontFamilies.body, fontSize: 14, lineHeight: 20, color: Palette.textMuted },
  save: { minHeight: 52, marginTop: Spacing.sm, borderRadius: Radius.sm, backgroundColor: Palette.forestGreen, alignItems: "center", justifyContent: "center" },
  saveOff: { opacity: 0.5 },
  saveText: { fontFamily: FontFamilies.bodyBold, fontSize: 16, color: Palette.onPrimary },
});
