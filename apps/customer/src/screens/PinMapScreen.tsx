// The pin map and its address details: port of web PinMapScreen.tsx at 62d2cf4 (boards C6, C6b, C6d, C7, C9, ED1, A1p).
// The map is the phone's own (DEC-06): Apple Maps on iPhone, Google Maps on Android, the tile map where neither can draw
// (components/GoMap). Every size, colour and word on top of the map is web's (ui.css 752-797, 997-1000).
// The flow is web's story 1500: a rest asks only whether a kitchen serves the place; the words of the place are looked up
// once, on Confirm. A place no kitchen serves, with a real pin code, keeps the card and offers "Invite the founders here".
// Not drawn: the kitchens on the map (web story 1138) and web's brown dot of the phone (the native map shows the phone's
// own dot when the phone's place is known). The served check is local here, so web's "We could not check this place" and
// its Try again never come.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform, type TextInputProps, type ViewStyle, type TextStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Ellipse, Path } from "react-native-svg";
import { InkButton, InkIcon, inkType, mixColor, useInk, type InkTokens } from "@goserve/ui-components";
import { placeIsServed } from "@goserve/shared-utils";
import { GoMap, type GoMapProps } from "../components/GoMap";
import { reverseAddress } from "../lib/geo";
import { HUB, addressText, boxOf, cardWords, currentPlace, detailsReason, distanceM, isPin, locLine, locWhy, lookAt, pinStrips, type Looked, type Place, type Saved, type SavedAddress, type Strip } from "../lib/addresses";

export type PinPick = { at: Place; words: Looked | null };
export interface PinMapScreenProps {
  center?: Place;            // where the pin starts; the kitchen's own place when nothing better is known
  kicker?: string;           // "Editing Home"
  confirmLabel?: string;
  edit?: Pick<SavedAddress, "label" | "address" | "house" | "landmark">;   // the saved row being changed; the details open filled with it
  recent?: boolean;          // the place came from search: Confirm makes a recent, the details ask no name
  here?: Place | null;       // the phone's place, when it is already known (web: only when location is allowed; this screen never asks)
  onBack: () => void;
  onSearch: (at: Place) => void;
  onSave: (a: Saved) => void;
  onUnserved?: (words: string, at: Place) => void;   // web onInvite: "Invite the founders here" on a pin no kitchen serves; not used when editing
  lookup?: (p: Place) => Looked | null;                // words known with no call (the kitchen's own point)
  reverse?: (p: Place) => Promise<Looked | null>;     // the map service's words for a point
  locate?: () => Promise<Place>;
  serve?: (p: Place) => boolean;                       // does a kitchen serve this place
  map?: React.ComponentType<GoMapProps>;               // the map box (the preview draws web's plain tile colour)
  start?: { words?: Looked | null; open?: boolean };   // the words Confirm already found for the start place; open: the details are up (previews)
}

const LOOKUP_MS = 6000;   // web story 1393: a lookup that never answers ends here
const limit = <T,>(p: Promise<T>): Promise<T | null> => Promise.race([p, new Promise<null>((ok) => setTimeout(() => ok(null), LOOKUP_MS))]);
const alpha = (hex: string, a: number): string => {
  const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${n[0]}, ${n[1]}, ${n[2]}, ${a})`;
};

/** Web's numbers for the pin map (ui.css 752-797, 997). Everything is in dp = CSS px. */
export const pinLayout = ({ color, size, shadow }: InkTokens) => {
  const eg = mixColor(color.textMuted, color.mdSurface, 0.65);   // .ui-eg and .ui-bar's line
  const float = [{ offsetX: 0, offsetY: 8, blurRadius: 24, spreadDistance: 0, color: "rgba(38, 53, 40, 0.12)" }];
  return {
    eg,
    root: { flex: 1, overflow: "hidden", backgroundColor: color.mdSurfaceVariant },
    // .ui-pinmap-pin: 60 x 80, its tip (62.5% down) on the pin's point
    pin: { position: "absolute", left: "50%", top: "50%", width: 60, height: 80, marginLeft: -30, marginTop: -50, zIndex: 600 },
    // .ui-pinmap-hint: 72 above the point, 8 / 14 inside, corners 10, 14 / 600 at 1.3, the arrow a 12 square turned 45
    hint: { position: "absolute", alignSelf: "center", bottom: "50%", marginBottom: 72, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: color.mdOnSurface, boxShadow: [{ offsetX: 0, offsetY: 8, blurRadius: 24, spreadDistance: 0, color: alpha(color.mdOnSurface, 0.18) }], zIndex: 600 },
    hintText: { ...inkType("body", 600, 14, 18.2), color: color.raised },
    hintTip: { position: "absolute", left: "50%", bottom: -6, width: 12, height: 12, marginLeft: -6, backgroundColor: color.mdOnSurface, transform: [{ rotate: "45deg" }] },
    // .ui-pinmap-top: 12 under the safe area, 16 from the sides, 12 between
    top: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 12, zIndex: 700 },
    back: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusPill, backgroundColor: color.mdSurface, boxShadow: float },
    search: { flex: 1, minWidth: 0, height: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusPill, backgroundColor: color.mdSurface, boxShadow: float },
    searchText: { flexShrink: 1, ...inkType("body", 400, 16, 23.2), color: color.textMuted },
    // .ui-pinmap-card: 16 from the sides and the foot, 24 / 20 inside, 12 between, corners 16
    card: { position: "absolute", left: 16, right: 16, gap: 12, paddingVertical: 24, paddingHorizontal: 20, borderRadius: 16, backgroundColor: color.mdSurface, boxShadow: float, zIndex: 700 },
    // .ui-pinmap-here: centred, 16 above the card, 48 high, 20 inside, corners 10, 16 / 600
    here: { position: "absolute", alignSelf: "center", bottom: "100%", marginBottom: 16, flexDirection: "row", alignItems: "center", gap: 10, height: 48, paddingHorizontal: 20, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 10, backgroundColor: color.mdSurface, boxShadow: float },
    hereText: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    kicker: { ...inkType("mono", 400, 12, 17.4), letterSpacing: 0.72, color: color.textMuted },
    place: { flexDirection: "row", alignItems: "center", gap: 10 },
    name: { flexShrink: 1, ...inkType("body", 600, 22, 26.4), color: color.mdOnSurface },
    addr: { ...inkType("body", 400, 15, 20.25), color: color.textMuted },
    quiet: { ...inkType("body", 400, 13, 17.55), color: color.textMuted },
    // .ui-pinmap-strip: 10 / 12 inside, corners 6, 14 at 1.35, regular weight
    strip: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 6, overflow: "hidden", ...inkType("body", 400, 14, 18.9) },
    ready: { backgroundColor: color.limeSoft, color: color.mdOnTertiary },
    warn: { backgroundColor: color.warmYellow, color: color.mdOnTertiary },
    error: { backgroundColor: color.mdError, color: color.mdOnError },
    credit: { ...inkType("mono", 400, 11, 15.95), color: color.textMuted },
    // .ui-pinmap-details: the sheet from the foot, 20 / 16 / 16 inside, 16 between, corners 20, white, shadow M
    sheet: { flexShrink: 1, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: color.raised, boxShadow: [...shadow.shadowM], zIndex: 700 },
    sheetBody: { gap: 16, paddingTop: 20, paddingHorizontal: 16 },
    sheetH: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdOnSurface },
    // .ui-pinmap-where: 12 above and below, a line over and under, 10 between
    where: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.mdOutlineVariant },
    whereWords: { flex: 1, minWidth: 0 },
    whereName: { ...inkType("body", 700, 16, 23.2), color: color.mdOnSurface },
    whereRest: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    change: { padding: 8 },
    changeText: { ...inkType("body", 600, 16, 23.2), color: color.mdPrimary },
    // .ui-field: the label 6 over its box; the box 10 / 12 inside, a 1 px .ui-eg line, white on the sheet (1395)
    field: { gap: 6 },
    label: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    input: { height: 45.2, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: eg, borderRadius: size.radiusS, backgroundColor: color.raised, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    inputMono: { ...inkType("mono", 400, 16, 23.2) },
    // .ui-bar: 44 high, one .ui-eg line, the parts split by the same line; the one picked lime-soft
    bar: { flexDirection: "row", height: 44, borderWidth: 1, borderColor: eg, borderRadius: size.radiusS, overflow: "hidden" },
    barItem: { flex: 1, alignItems: "center", justifyContent: "center" },
    barRule: { borderLeftWidth: 1, borderLeftColor: eg },
    barOn: { backgroundColor: color.limeSoft },
    barText: { ...inkType("body", 600, 14, 20.3), color: color.mdOnSurface },
    barTextOn: { color: color.mdOnTertiary },
    // .ui-reason: centred, 14, muted, 12 under it
    reason: { marginBottom: 12, textAlign: "center", ...inkType("body", 400, 14, 20.3), color: color.textMuted },
  } as const;
};

/** Where the pin's point sits (web story 1392). The pin step: the middle, raised on a short screen so Current Location never
 *  covers it (its box ends 30 below the point, then 8). The details step: the middle of the map left above the sheet
 *  (the screen lays the map box out above the sheet, so it needs no sum there; kept for the record of web's numbers). */
export function pinPoint(o: { height: number; hereTop: number | null; sheet: number | null }): number {
  if (o.sheet !== null) return (o.height - o.sheet) / 2;
  if (o.hereTop === null) return o.height / 2;
  return o.height / 2 - Math.max(0, Math.round(o.height / 2 - (o.hereTop - 38)));
}

/** The pin of web (boards C6, C6b, C9): the halo, the shadow, the marker and its white eye. */
const WebPin: React.FC<{ color: string; ink: string }> = ({ color, ink }) => (
  <Svg width={60} height={80} viewBox="177 354 60 80">
    <Circle cx={207} cy={400} r={30} fill={color} opacity={0.14} />
    <Ellipse cx={207} cy={404} rx={7} ry={3} fill={ink} opacity={0.3} />
    <Path d="M207 360 c-9 0 -15 7 -15 15 c0 11 15 29 15 29 s15 -18 15 -29 c0 -8 -6 -15 -15 -15z" fill={color} />
    <Circle cx={207} cy={375} r={5} fill="#ffffff" />
  </Svg>
);
const HereMark: React.FC<{ color: string }> = ({ color }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
    <Circle cx={12} cy={12} r={8} /><Circle cx={12} cy={12} r={3} fill={color} stroke="none" /><Path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </Svg>
);
const PlaceMark: React.FC<{ color: string }> = ({ color }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 22s7-7.2 7-12a7 7 0 1 0-14 0c0 4.8 7 12 7 12z" /><Circle cx={12} cy={10} r={2.6} fill="#ffffff" />
  </Svg>
);

export function PinMapScreen({ center = HUB, kicker, confirmLabel = "Confirm & proceed", edit, recent, here = null, onBack, onSearch, onSave, onUnserved, lookup = lookAt, reverse = reverseAddress, locate = currentPlace, serve = (p) => placeIsServed({ latitude: p.lat, longitude: p.lng }), map: MapBox = GoMap, start }: PinMapScreenProps) {
  const { tokens } = useInk();
  const s = pinLayout(tokens);
  const insets = useSafeAreaInsets();
  const [point, setPoint] = useState<Place>(center);
  const [goTo, setGoTo] = useState<Place>(center);              // where the screen moves the map (a move the map made itself is not sent back)
  const [moving, setMoving] = useState(false);                   // web movestart: Confirm waits for the rest
  const [moved, setMoved] = useState(false);                     // web story 1389: the hint shows until the person moves the map
  const [note, setNote] = useState<string | null>(null);
  const [words, setWords] = useState<Looked | null>(start?.words ?? null);   // the words Confirm found for this place
  const [failed, setFailed] = useState(false);
  const [finding, setFinding] = useState(false);
  const looked = useRef<{ at: Place; words: Looked | null } | null>(start?.words !== undefined ? { at: center, words: start.words } : null);
  const sync = edit ? lookup(center) : null;   // Edit opens the filled sheet; web looks the saved place up first
  const [pick, setPick] = useState<PinPick | null>(edit && sync ? { at: center, words: sync } : start?.open ? { at: center, words: start.words ?? null } : null);
  const draft = useRef<Draft | null>(null);
  const ask = useRef(0);
  const [box, setBox] = useState({ height: 0, hereTop: null as number | null });
  const served = serve(point);

  const rest = (at: Place) => {
    if (pick) return;   // the map stays still behind the sheet; its own re-centring is not a new place
    setMoving(false);
    if (distanceM(at, point) < 1) return;   // the same place (under a metre): nothing changes, so no flash
    ask.current++;   // a lookup still out is for the old place
    looked.current = null;
    setPoint(at); setWords(null); setFailed(false); setFinding(false);
  };
  // Confirm and Edit's first open: the one lookup for the pin's place, then the sheet (or, for a place no kitchen serves, the invite).
  const confirm = async () => {
    const p = point;
    if (looked.current) return setPick({ at: p, words: looked.current.words });
    const mine = ++ask.current;
    setFinding(true);
    const w = await limit(reverse(p).catch(() => null));
    if (mine !== ask.current) return;   // the pin moved while the lookup was out
    setFinding(false); setWords(w); setFailed(!w);
    looked.current = { at: p, words: w };
    if (!serve(p) && !edit && onUnserved && w?.pin && isPin(w.pin)) return;   // board C6d: the card says the no and offers the invite
    setPick({ at: p, words: w });
  };
  const opened = useRef(false);
  useEffect(() => { if (edit && !pick && !opened.current) { opened.current = true; void confirm(); } }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const toPhone = async () => {
    setNote(null);
    try { const p = await locate(); setGoTo({ ...p }); rest(p); } catch (e) { setNote(locLine(locWhy(e), "move the map to your place")); }
  };

  const name = cardWords(words?.address ?? null);
  const was = edit ? boxOf(edit, words?.address ?? "") : null;   // board C9: Editing shows the saved box and landmark in front of the words of the pin
  const editLine = was ? [was.house, was.landmark ? `near ${was.landmark}` : ""].filter(Boolean).join(", ") : "";
  const addr = editLine ? `${editLine} · ${name.rest}`.replace(/ · $/, "") : name.rest;
  const far = !edit && onUnserved && !served && words?.pin && isPin(words.pin) ? words : null;
  const strips: Strip[] = pinStrips({ served, here, pin: point });
  const pinY = pinPoint({ height: box.height, hereTop: pick ? null : box.hereTop, sheet: null });
  // The map box keeps its middle on the pin's point, so the pin and its hint sit at the box's middle and need no sum:
  // a raised pin, the box reaches above the screen; on the details step the box is the room above the sheet (web --sheet-h).
  const mapStyle: ViewStyle = pick ? { flex: 1, overflow: "hidden" }
    : { position: "absolute", left: 0, right: 0, top: 2 * pinY - box.height, height: box.height ? 2 * box.height - 2 * pinY : "100%" };
  const top = insets.top + 12;
  const cramped = box.height > 0 && pinY - 72 - 34 < top + 48 + 8;   // web story 1389: no room for the bubble under the top row

  return (
    <View style={s.root as ViewStyle} testID="pin-map-screen" accessibilityLabel="Pin map" onLayout={(e) => { const h = e.nativeEvent.layout.height; setBox((b) => (b.height === h ? b : { ...b, height: h })); }}>
      <View style={mapStyle} testID="map-surface" accessibilityLabel="Map" pointerEvents={pick ? "none" : "auto"}>
        <MapBox center={goTo} here={here} onStart={() => { setMoving(true); setMoved(true); }} onMove={rest} />
        <View style={s.pin as ViewStyle} pointerEvents="none" testID="map-pin" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <WebPin color={tokens.color.mdPrimary} ink={tokens.color.mdOnSurface} />
        </View>
        {!moved && !pick && !cramped && (
          <View style={s.hint as ViewStyle} pointerEvents="none" accessibilityLiveRegion="polite">
            <View style={s.hintTip as ViewStyle} />
            <Text style={s.hintText}>Move the map to set the pin</Text>
          </View>
        )}
      </View>
      <View style={[s.top as ViewStyle, { top }]} pointerEvents="box-none">
        <Pressable style={s.back as ViewStyle} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" testID="pin-map-back-btn">
          <InkIcon name="back" size={22} color={tokens.color.mdOnSurface} />
        </Pressable>
        {!pick && (
          <Pressable style={s.search as ViewStyle} onPress={() => onSearch(point)} accessibilityRole="button" accessibilityLabel="Search an area or address" testID="pin-map-search-btn">
            <InkIcon name="search" size={20} stroke={2} color={tokens.color.textMuted} />
            <Text style={s.searchText} numberOfLines={1}>Search an area or address</Text>
          </Pressable>
        )}
      </View>
      {!pick && (
        <View style={[s.card as ViewStyle, { bottom: insets.bottom + 16 }]} testID="map-address-sheet"
          onLayout={(e) => { const y = e.nativeEvent.layout.y - 16 - 48; setBox((b) => (b.hereTop === y ? b : { ...b, hereTop: y })); }}>
          <Pressable style={s.here as ViewStyle} onPress={() => void toPhone()} accessibilityRole="button" testID="map-current-location-btn">
            <HereMark color={tokens.color.mdPrimary} />
            <Text style={s.hereText}>Current Location</Text>
          </Pressable>
          {!!kicker && <Text style={s.kicker}>{kicker}</Text>}
          <View style={s.place as ViewStyle}>
            <PlaceMark color={tokens.color.mdPrimary} />
            <Text style={s.name}>{name.name}</Text>
          </View>
          {!!addr && <Text style={s.addr} numberOfLines={2}>{addr}</Text>}
          {failed && <Text style={[s.addr, s.quiet]}>Could not read the address, the pin still counts</Text>}
          {!!note && <Text style={[s.addr, s.quiet]} accessibilityRole="alert">{note}</Text>}
          {strips.map((x) => <Text key={x.kind} style={[s.strip, s[x.kind]] as TextStyle[]} accessibilityLiveRegion="polite" testID={`strip-${x.kind}`}>{x.text}</Text>)}
          <InkButton label={finding ? "Finding the address…" : far ? "Invite the founders here" : confirmLabel} disabled={moving || finding}
            onPress={() => { if (far) onUnserved?.(far.address, point); else void confirm(); }} testID="map-address-confirm-btn" />
          <Text style={s.credit}>© OpenStreetMap contributors</Text>
        </View>
      )}
      {pick && (
        <KeyboardAvoidingView style={{ flexShrink: 1, maxHeight: box.height ? box.height - 24 : undefined, zIndex: 700 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <DetailsSheet pick={pick} edit={edit} recent={recent && !edit} draft={draft.current} onDraft={(d) => { draft.current = d; }} onChange={() => setPick(null)} onSave={onSave} bottom={insets.bottom} />
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const CHIPS = ["Home", "Office", "Other"] as const;
type Chip = (typeof CHIPS)[number];
type Draft = { house: string; landmark: string; chip: Chip; custom: string; area: string; pinText: string };

/** Web's JoinedBar (.ui-bar): one bar split into equal parts; the picked part lime-soft. */
function JoinedBar({ label, options, value, onPick }: { label: string; options: readonly Chip[]; value: Chip; onPick: (v: Chip) => void }) {
  const { tokens } = useInk();
  const s = pinLayout(tokens);
  return (
    <View style={s.bar as ViewStyle} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o, i) => (
        <Pressable key={o} style={[s.barItem as ViewStyle, i > 0 && (s.barRule as ViewStyle), o === value && (s.barOn as ViewStyle)]} onPress={() => onPick(o)} accessibilityRole="radio" accessibilityState={{ selected: o === value }} testID={`save-as-${o}`}>
          <Text style={[s.barText, o === value && s.barTextOn]}>{o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** One labelled box (web .ui-field with .ui-eg): the label 6 over the box. */
function Field({ label, mono, ...input }: { label: string; mono?: boolean } & TextInputProps) {
  const { tokens } = useInk();
  const s = pinLayout(tokens);
  return (
    <View style={s.field as ViewStyle}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={s.eg} {...input} style={[s.input as TextStyle, mono && s.inputMono]} />
    </View>
  );
}

/** The words the rider needs, and the save (web DetailsSheet, board C7-PinDetails). The pin's exact place is the one the map rested on. */
export function DetailsSheet({ pick, edit, recent, draft, onDraft, onChange, onSave, bottom = 0 }: {
  pick: PinPick; recent?: boolean; edit?: PinMapScreenProps["edit"]; draft?: Draft | null; onDraft?: (d: Draft) => void; onChange: () => void; onSave: (a: Saved) => void; bottom?: number;
}) {
  const { tokens } = useInk();
  const s = pinLayout(tokens);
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
    <View style={s.sheet as ViewStyle} accessibilityViewIsModal accessibilityLabel={title} testID="address-details-sheet">
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[s.sheetBody as ViewStyle, { paddingBottom: bottom + 16 }]}>
        <Text style={s.sheetH} accessibilityRole="header">{title}</Text>
        <View style={s.where as ViewStyle}>
          <InkIcon name="pin" size={22} color={tokens.color.mdPrimary} />
          <View style={s.whereWords as ViewStyle}>
            <Text style={s.whereName}>{name.name}</Text>
            {!!name.rest && <Text style={s.whereRest} numberOfLines={1}>{name.rest}</Text>}
          </View>
          <Pressable style={s.change as ViewStyle} onPress={onChange} accessibilityRole="button" testID="details-change-btn"><Text style={s.changeText}>Change</Text></Pressable>
        </View>
        {needArea && <Field label="Area or street" maxLength={200} value={d.area} onChangeText={(area) => set({ area })} testID="pd-area" />}
        {needPin && <Field label="Pin code" mono keyboardType="number-pad" maxLength={6} placeholder="e.g. 123456" value={d.pinText} onChangeText={(t) => set({ pinText: t.trim() })} testID="pd-pin" />}
        <Field label="House, street, colony, ward" placeholder="e.g. Flat 4, Green Park" maxLength={120} value={d.house} onChangeText={(house) => set({ house })} testID="pd-house" />
        <Field label="Landmark (optional)" placeholder="e.g. near the park gate" maxLength={120} value={d.landmark} onChangeText={(landmark) => set({ landmark })} testID="pd-landmark" />
        {!recent && (
          <View style={s.field as ViewStyle}>
            <Text style={[s.label, { letterSpacing: 0.72 }]}>Save as</Text>
            <JoinedBar label="Save as" options={CHIPS} value={d.chip} onPick={(chip) => set({ chip })} />
          </View>
        )}
        {!recent && d.chip === "Other" && <Field label="Name this place" maxLength={30} value={d.custom} onChangeText={(custom) => set({ custom })} testID="pd-name" />}
        {!!reason && <Text style={s.reason} accessibilityLiveRegion="polite">{reason}</Text>}
        <InkButton label={edit ? "Save changes" : recent ? "Deliver here" : "Save address"} disabled={!!reason} onPress={save} testID="details-save-btn" />
      </ScrollView>
    </View>
  );
}
