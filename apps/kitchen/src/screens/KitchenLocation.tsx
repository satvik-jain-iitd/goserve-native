// Port of web KitchenLocation (story #1052): the Location row in the kitchen form.
// The pin map screen is not ported; a tap calls onOpen. The address words come via props (no network).
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import Svg, { Path, Circle } from "react-native-svg";
import { Palette, Radius, Spacing } from "@goserve/design-system";

export type Loc = { lat: number; lng: number; accuracy?: number | null; at?: string | null };

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
export const locationLine = (l: Loc): string =>
  [`${l.lat.toFixed(4)}, ${l.lng.toFixed(4)}`, l.at ? `set ${day(l.at)}` : ""].filter(Boolean).join(" · ");

export interface KitchenLocationProps {
  loc: Loc | null;
  /** Address words for the pin, if known. */
  address?: string | null;
  onOpen: () => void;
}

export function KitchenLocation({ loc, address, onOpen }: KitchenLocationProps) {
  const title = !loc ? "Set the location" : address ? address.split(",").slice(0, 2).join(",").trim() : "Pinned on the map";
  return (
    <View style={s.field}>
      <Text style={s.label}>Location</Text>
      <TouchableOpacity style={s.row} onPress={onOpen} accessibilityRole="button" testID="location-row">
        <View style={s.icon}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill={Palette.ink}>
            <Path d="M12 22s7-7.2 7-12a7 7 0 1 0-14 0c0 4.8 7 12 7 12z" />
            <Circle cx={12} cy={10} r={2.6} fill="#ffffff" />
          </Svg>
        </View>
        <View style={s.words}>
          <Text style={s.title} numberOfLines={1}>{title}</Text>
          <Text style={s.sub} testID="location-line">
            {loc ? locationLine(loc) : "No location yet. Nearest rider cannot be picked."}
          </Text>
        </View>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={Palette.textMuted} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M9 6l6 6-6 6" />
        </Svg>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  field: { marginBottom: Spacing.lg },
  label: { color: Palette.textMuted, fontSize: 13, marginBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderWidth: 1, borderColor: Palette.textMuted, borderRadius: Radius.sm },
  icon: { width: 22, alignItems: "center" },
  words: { flex: 1 },
  title: { color: Palette.ink, fontSize: 15, fontWeight: "600" },
  sub: { color: Palette.textMuted, fontSize: 12, fontFamily: "monospace", marginTop: 2 },
});

export default KitchenLocation;
