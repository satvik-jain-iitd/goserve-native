// The card of the pin map: port of web origin/main:app/src/screens/PinMapScreen.tsx (ac13c7ab), `.ui-pinmap-card`.
// Order as on web: Current Location, the kicker, the place, the quiet lines, the served strip, the one main button.
// Owner rule over web: the strip never says how far the kitchen is ("We deliver here" only), and there is no "km from where you are now" strip.
// No map credit: the map behind is drawn by us, not OpenStreetMap tiles.
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Palette, Radius, Spacing, FontFamilies, Elevation, Typography } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface MapAddressSheetProps {
  name: string;               // the first words of the place, or "Pin on the map"
  rest?: string;              // the words after the name
  kicker?: string;            // "Editing Home"
  failed?: boolean;           // the address could not be read
  note?: string | null;       // why Current Location did not work
  served: boolean;
  confirmLabel: string;
  onConfirm: () => void;
  onCurrentLocation: () => void;
  testID?: string;
}

export function MapAddressSheet({ name, rest, kicker, failed, note, served, confirmLabel, onConfirm, onCurrentLocation, testID = "map-address-sheet" }: MapAddressSheetProps) {
  return (
    <View style={s.card} testID={testID}>
      <TouchableOpacity style={s.here} onPress={onCurrentLocation} activeOpacity={0.85} accessibilityRole="button" testID="map-current-location-btn">
        <GoIcon.Gps size={20} color={Palette.forestGreen} />
        <Text style={s.hereText}>Current Location</Text>
      </TouchableOpacity>
      {!!kicker && <Text style={s.kicker}>{kicker}</Text>}
      <View style={s.place}>
        <GoIcon.Pin size={24} color={Palette.forestGreen} />
        <Text style={s.name} numberOfLines={1}>{name}</Text>
      </View>
      {!!rest && <Text style={s.addr} numberOfLines={2}>{rest}</Text>}
      {failed && <Text style={s.addr}>Could not read the address, the pin still counts</Text>}
      {!!note && <Text style={s.addr} accessibilityRole="alert">{note}</Text>}
      <Text style={[s.strip, served ? s.ready : s.error]} accessibilityLiveRegion="polite" testID="serviceability-strip">
        {served ? "We deliver here" : "Not in our area yet"}
      </Text>
      <TouchableOpacity style={s.btn} onPress={onConfirm} activeOpacity={0.85} accessibilityRole="button" testID="map-address-confirm-btn">
        <Text style={s.btnText}>{confirmLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  card: { position: "absolute", left: Spacing.base, right: Spacing.base, bottom: Spacing.lg, backgroundColor: Palette.surface, borderRadius: Radius.md, padding: Spacing.base, gap: Spacing.sm, zIndex: 700, ...Elevation.floating },
  here: { position: "absolute", alignSelf: "center", bottom: "100%", marginBottom: Spacing.base, flexDirection: "row", alignItems: "center", gap: Spacing.sm, height: 44, paddingHorizontal: Spacing.base, borderRadius: Radius.sm, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.outlineVariant, ...Elevation.card },
  hereText: { fontFamily: FontFamilies.bodyBold, fontSize: 15, color: Palette.ink },
  kicker: { fontFamily: FontFamilies.mono, fontSize: 12, letterSpacing: 0.4, color: Palette.textMuted },
  place: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  name: { flex: 1, ...Typography.title, color: Palette.ink },
  addr: { fontFamily: FontFamilies.body, fontSize: 14, lineHeight: 19, color: Palette.textMuted },
  strip: { fontFamily: FontFamilies.bodyBold, fontSize: 14, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, borderRadius: Radius.sm, overflow: "hidden" },
  ready: { color: Palette.statusReady, backgroundColor: Palette.statusReadyBg },
  error: { color: Palette.statusFailed, backgroundColor: Palette.statusFailedBg },
  btn: { minHeight: 52, borderRadius: Radius.sm, backgroundColor: Palette.forestGreen, alignItems: "center", justifyContent: "center" },
  btnText: { fontFamily: FontFamilies.bodyBold, fontSize: 16, color: Palette.onPrimary },
});
