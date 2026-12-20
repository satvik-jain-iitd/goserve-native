// The pin map's frame, shared by the customer's address pin and the admin's kitchen pin (web PinMapScreen at 62d2cf4,
// boards C6, C6b, C6d, C9, A1p, A12): the map box (the phone's own map, DEC-06), web's pin and its hint at the box's middle,
// the Back and search row, the card with Current Location, and the room for a details sheet under the map.
// Every size and colour is web's (ui.css 752-797, 997-1000). What each screen does on a rest and on its button stays its own.
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Ellipse, Path } from "react-native-svg";
import { useInk, type InkTokens } from "./InkTheme";
import { inkType } from "./InkLanding";
import { InkButton } from "./InkLanding";
import { InkIcon } from "./InkIcons";
import { mixColor } from "./InkForm";
import { GoMap, type GoMapProps } from "./GoMap";

export type InkPinStrip = { kind: "ready" | "warn" | "error" | "check"; text: string };   // check: N-40 (CR-0036), the place is being checked
type Point = { lat: number; lng: number };

const alpha = (hex: string, a: number): string => {
  const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${n[0]}, ${n[1]}, ${n[2]}, ${a})`;
};

/** Web's numbers for the pin map (ui.css 752-797, 997). Everything is in dp = CSS px. */
export const pinLayout = ({ theme, color, size, shadow }: InkTokens) => {
  const eg = mixColor(color.textMuted, color.mdSurface, 0.65);   // .ui-eg's placeholder words (the lines are the outline colour, CR-0010)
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
    // its place in fixed numbers: on Android, bottom "100%" of a card with no set height put it 16 into the card (rig, a3e1dce)
    here: { position: "absolute", alignSelf: "center", top: -(48 + 16), flexDirection: "row", alignItems: "center", gap: 10, height: 48, paddingHorizontal: 20, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 10, backgroundColor: color.mdSurface, boxShadow: float },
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
    check: { backgroundColor: color.cream, color: color.textMuted },   // N-40 (web CR-0036, daf7a671 .ui-pinmap-strip.check): quiet grey on cream
    error: { backgroundColor: color.mdErrorFill, color: color.mdOnError, borderWidth: theme === "night" ? 1.5 : 0, borderColor: color.error },   // CR-0026
    credit: { ...inkType("mono", 400, 11, 15.95), color: color.textMuted },
    // .ui-pinmap-credit.on-map (web story 2029, d7bd130): on the details step the credit sits on the map just above the sheet,
    // 16 from the left, on its own paper (2 / 6 inside, corners s). On Android it stands above Google's logo, which must stay seen.
    creditOnMap: { position: "absolute", left: 16, bottom: Platform.OS === "android" ? 36 : 8, zIndex: 2, paddingVertical: 2, paddingHorizontal: 6, borderRadius: size.radiusS, overflow: "hidden", backgroundColor: color.mdSurface },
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
    // .ui-field: the label 6 over its box; the box 10 / 12 inside, a 1 px outline line (CR-0010), white on the sheet (1395)
    field: { gap: 6 },
    label: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    input: { height: 45.2, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, backgroundColor: color.raised, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    inputMono: { ...inkType("mono", 400, 16, 23.2) },
    // .ui-bar: 46 high with its 1 dp edges inside, so each part is 44 (N-42, CR-0041); one outline line (CR-0010), the parts
    // split by the same line; the one picked lime-soft
    bar: { flexDirection: "row", height: 46, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, overflow: "hidden" },
    barItem: { flex: 1, alignItems: "center", justifyContent: "center" },
    barRule: { borderLeftWidth: 1, borderLeftColor: color.mdOutline },
    barOn: { backgroundColor: color.limeSoft },
    barText: { ...inkType("body", 600, 14, 20.3), color: color.mdOnSurface },
    barTextOn: { color: color.mdOnTertiary },
  } as const;
};

/** N-42 (web CR-0044, daf7a671): under 600 tall the details sheet's gaps tighten, so Save stays on screen. */
export const sheetBodyAt = (height: number) => (height > 0 && height <= 600 ? { gap: 12, paddingTop: 16 } : null);

/** Where the pin's point sits (web story 1392). The pin step: the middle, raised on a short screen so Current Location never
 *  covers it (its box ends 30 below the point, then 8). The details step: the middle of the map left above the sheet
 *  (the screen lays the map box out above the sheet, so it needs no sum there; kept for the record of web's numbers). */
export function pinPoint(o: { height: number; hereTop: number | null; sheet: number | null }): number {
  if (o.sheet !== null) return (o.height - o.sheet) / 2;
  if (o.hereTop === null) return o.height / 2;
  return o.height / 2 - Math.max(0, Math.round(o.height / 2 - (o.hereTop - 38)));
}

/** The pin of web (boards C6, C6b, C9): the halo, the shadow, the marker and its white eye. */
export const WebPin: React.FC<{ color: string; ink: string }> = ({ color, ink }) => (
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


export interface InkPinMapProps {
  goTo: Point;                                   // where the screen moves the map (a move the map made itself is not sent back)
  zoom?: number;                                 // the first zoom: 17, or 12 for a city with no place yet
  here?: Point | null;                           // the phone's place, when already known: the native map shows its own dot
  onStart: () => void;                           // the person moved the map
  onMove: (at: Point) => void;                   // the map came to rest here
  map?: React.ComponentType<GoMapProps>;         // the map box (the preview draws the rig's plain tile colour)
  onBack: () => void;
  onSearch?: () => void;                         // the search bar (not in the kitchen admin's mode)
  hint?: boolean;                                // "Move the map to set the pin" (web story 1389)
  kicker?: string;
  name: string;                                  // the first words of the place, or "Pin on the map"
  addr?: string;
  quiet?: string[];                              // the small lines: the address could not be read, why the phone was not found
  strips?: InkPinStrip[];
  button: { label: string; disabled?: boolean; onPress: () => void };
  onHere: () => void;                            // Current Location
  details?: React.ReactNode;                     // the details step: the sheet under the map; the card and the search go
  ola?: boolean;                                 // the words came from Ola Maps: the credit names it first (web PinMapScreen 306)
}

export function InkPinMap({ goTo, zoom, here = null, onStart, onMove, map: MapBox = GoMap, onBack, onSearch, hint = false, kicker, name, addr, quiet = [], strips = [], button, onHere, details, ola = false }: InkPinMapProps) {
  const { tokens } = useInk();
  const s = pinLayout(tokens);
  const insets = useSafeAreaInsets();
  const [box, setBox] = useState({ height: 0, hereTop: null as number | null });
  const open = !!details;
  const pinY = pinPoint({ height: box.height, hereTop: open ? null : box.hereTop, sheet: null });
  // The map box keeps its middle on the pin's point, so the pin and its hint sit at the box's middle and need no sum:
  // a raised pin, the box reaches above the screen; on the details step the box is the room above the sheet (web --sheet-h).
  const mapStyle: ViewStyle = open ? { flex: 1, overflow: "hidden" }
    : { position: "absolute", left: 0, right: 0, top: 2 * pinY - box.height, height: box.height ? 2 * box.height - 2 * pinY : "100%" };
  const top = insets.top + 12;
  const cramped = box.height > 0 && pinY - 72 - 34 < top + 48 + 8;   // web story 1389: no room for the bubble under the top row
  // The map's own logo (Google's must stay in sight) sits above the card: as much room kept clear at the top as at the foot,
  // so the middle of the map, where the pin points, does not move.
  const padding = !open && box.height > 0 && box.hereTop !== null ? Math.max(0, box.height - (box.hereTop + 64) + 4) : 0;
  return (
    <View style={s.root as ViewStyle} testID="pin-map-screen" accessibilityLabel="Pin map" onLayout={(e) => { const h = e.nativeEvent.layout.height; setBox((b) => (b.height === h ? b : { ...b, height: h })); }}>
      <View style={mapStyle} testID="map-surface" accessibilityLabel="Map" pointerEvents={open ? "none" : "auto"}>
        <MapBox center={goTo} zoom={zoom} here={here} onStart={onStart} onMove={onMove} padding={padding} />
        <View style={s.pin as ViewStyle} pointerEvents="none" testID="map-pin" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <WebPin color={tokens.color.mdPrimary} ink={tokens.color.mdOnSurface} />
        </View>
        {open && <Text style={[s.credit, s.creditOnMap] as TextStyle[]} testID="map-credit-on-map">{ola ? "Ola Maps · " : ""}© OpenStreetMap contributors</Text>}
        {hint && !open && !cramped && (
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
        {!open && onSearch && (
          <Pressable style={s.search as ViewStyle} onPress={onSearch} accessibilityRole="button" accessibilityLabel="Search an area or address" testID="pin-map-search-btn">
            <InkIcon name="search" size={20} stroke={2} color={tokens.color.textMuted} />
            <Text style={s.searchText} numberOfLines={1}>Search an area or address</Text>
          </Pressable>
        )}
      </View>
      {!open && (
        <View style={[s.card as ViewStyle, { bottom: insets.bottom + 16 }]} testID="map-address-sheet"
          onLayout={(e) => { const y = e.nativeEvent.layout.y - 16 - 48; setBox((b) => (b.hereTop === y ? b : { ...b, hereTop: y })); }}>
          <Pressable style={s.here as ViewStyle} onPress={onHere} accessibilityRole="button" testID="map-current-location-btn">
            <HereMark color={tokens.color.mdPrimary} />
            <Text style={s.hereText}>Current Location</Text>
          </Pressable>
          {!!kicker && <Text style={s.kicker}>{kicker}</Text>}
          <View style={s.place as ViewStyle}>
            <PlaceMark color={tokens.color.mdPrimary} />
            <Text style={s.name}>{name}</Text>
          </View>
          {!!addr && <Text style={s.addr} numberOfLines={2}>{addr}</Text>}
          {quiet.map((q) => <Text key={q} style={[s.addr, s.quiet]} accessibilityLiveRegion="polite">{q}</Text>)}
          {strips.map((x) => <Text key={`${x.kind}:${x.text}`} style={[s.strip, s[x.kind]] as TextStyle[]} accessibilityLiveRegion="polite" testID={`strip-${x.kind}`}>{x.text}</Text>)}
          <InkButton label={button.label} disabled={button.disabled} onPress={button.onPress} testID="map-address-confirm-btn" />
          <Text style={s.credit}>{ola ? "Ola Maps · " : ""}© OpenStreetMap contributors</Text>
        </View>
      )}
      {open && (
        <KeyboardAvoidingView style={{ flexShrink: 1, maxHeight: box.height ? box.height - 24 : undefined, zIndex: 700 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          {details}
        </KeyboardAvoidingView>
      )}
    </View>
  );
}
