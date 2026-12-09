// Port of web KitchenLocation (story #1052, 62d2cf4): the Location row in the kitchen form and on a kitchen's page.
// Parity pass 1 (states edit-kitchen, add-kitchen, add-kitchen-location): web's .ui-locrow (ui.css 802 to 809).
// The pin map opens through onOpen (DEC-06: a native map). The address words come via props (no network).
import React from "react";
import { Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { InkIcon, inkType, useInk, type InkTokens } from "@goserve/ui-components";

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
  /** In a form (.ui-form .ui-field) the label sits 4 above the row; on a kitchen's page 6, with 16 above and below. */
  inForm?: boolean;
}

/** Web's numbers: the label DM Mono 12 muted; the row 64 at least, 12 and 14 inside, a 1 px line, 6 corners, the card and its shadow;
 *  the 40 icon box (6 corners, surface-variant) with the brand pin; the title 600 16 / 19.2; the line DM Mono 12 muted; the arrow muted. */
export const locLayout = ({ color, shadow }: InkTokens) =>
  ({
    field: { gap: 6, marginVertical: 16 },
    fieldForm: { gap: 4, marginVertical: 0 },
    label: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 6, backgroundColor: color.card, boxShadow: [...shadow.elev1] },
    icon: { width: 40, height: 40, borderRadius: 6, backgroundColor: color.mdSurfaceVariant, alignItems: "center", justifyContent: "center" },
    words: { flex: 1, minWidth: 0, gap: 2 },
    title: { ...inkType("body", 600, 16, 19.2), color: color.mdOnSurface },
    sub: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    go: { width: 24, alignItems: "center" },
  }) as const;

export function KitchenLocation({ loc, address, onOpen, inForm = false }: KitchenLocationProps) {
  const { tokens } = useInk();
  const s = locLayout(tokens);
  const title = !loc ? "Set the location" : address ? address.split(",").slice(0, 2).join(",").trim() : "Pinned on the map";
  return (
    <View style={[s.field as ViewStyle, inForm && (s.fieldForm as ViewStyle)]}>
      <Text style={s.label as TextStyle}>Location</Text>
      <Pressable style={s.row as ViewStyle} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Location: ${title}`} testID="location-row">
        <View style={s.icon as ViewStyle}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill={tokens.color.mdPrimary}>
            <Path d="M12 22s7-7.2 7-12a7 7 0 1 0-14 0c0 4.8 7 12 7 12z" />
            <Circle cx={12} cy={10} r={2.6} fill="#ffffff" />
          </Svg>
        </View>
        <View style={s.words as ViewStyle}>
          <Text style={s.title as TextStyle} numberOfLines={1}>{title}</Text>
          <Text style={s.sub as TextStyle} testID="location-line">{loc ? locationLine(loc) : "No location yet. Nearest rider cannot be picked."}</Text>
        </View>
        <View style={s.go as ViewStyle}><InkIcon name="go" size={20} color={tokens.color.textMuted} /></View>
      </Pressable>
    </View>
  );
}

export default KitchenLocation;
