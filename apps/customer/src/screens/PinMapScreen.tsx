// The pin map and its address details: port of web PinMapScreen.tsx at 62d2cf4 (boards C6, C6b, C6d, C7, C9, ED1, A1p).
// The map is the phone's own (DEC-06): Apple Maps on iPhone, Google Maps on Android, the tile map where neither can draw
// (components/GoMap). Every size, colour and word on top of the map is web's (ui.css 752-797, 997-1000).
// The flow is web's story 1500: a rest asks only whether a kitchen serves the place; the words of the place are looked up
// once, on Confirm. A place no kitchen serves, with a real pin code, keeps the card and offers "Invite the founders here".
// Not drawn: the kitchens on the map (web story 1138) and web's brown dot of the phone (the native map shows the phone's
// own dot when the phone's place is known). The served check is local here, so web's "We could not check this place" and
// its Try again never come.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, type TextInputProps, type ViewStyle, type TextStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkButton, InkIcon, InkPinMap, pinLayout, pinPoint, useInk, type GoMapProps } from "@goserve/ui-components";
import { placeIsServed } from "@goserve/shared-utils";
import { reverseAddress } from "../lib/geo";
import { apiClient, liveMap } from "@goserve/api-client";
import { HUB, addressText, boxOf, cardWords, currentPlace, detailsReason, distanceM, isPin, locLine, locWhy, lookAt, pinStrips, type Looked, type Place, type Saved, type SavedAddress, type Strip } from "../lib/addresses";

export { pinLayout, pinPoint };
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
export function PinMapScreen(props: PinMapScreenProps) {
  const insets = useSafeAreaInsets();
  return <PinFlow {...props} bottom={insets.bottom} />;
}

function PinFlow({ center = HUB, kicker, confirmLabel = "Confirm & proceed", edit, recent, here = null, onBack, onSearch, onSave, onUnserved, lookup = lookAt, reverse = apiClient.live ? liveMap.findAddress : reverseAddress, locate = currentPlace, serve = (p) => placeIsServed({ latitude: p.lat, longitude: p.lng }), map: MapBox, start, bottom }: PinMapScreenProps & { bottom: number }) {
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
  return (
    <InkPinMap ola={(words as { from?: string } | null)?.from === "ola"} goTo={goTo} here={here} map={MapBox} onStart={() => { setMoving(true); setMoved(true); }} onMove={rest}
      onBack={onBack} onSearch={() => onSearch(point)} hint={!moved} kicker={kicker} name={name.name} addr={addr}
      quiet={[failed ? "Could not read the address, the pin still counts" : "", note ?? ""].filter(Boolean)} strips={strips}
      button={{ label: finding ? "Finding the address…" : far ? "Invite the founders here" : confirmLabel, disabled: moving || finding, onPress: () => { if (far) onUnserved?.(far.address, point); else void confirm(); } }}
      onHere={() => void toPhone()}
      details={pick ? <DetailsSheet pick={pick} edit={edit} recent={recent && !edit} draft={draft.current} onDraft={(d) => { draft.current = d; }} onChange={() => setPick(null)} onSave={onSave} bottom={bottom} /> : undefined} />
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
