// Port of web KitchenLocation (story #1052, 62d2cf4): the Location row in the kitchen form and on a kitchen's page.
// Parity pass 1 (states edit-kitchen, add-kitchen, add-kitchen-location): web's .ui-locrow (ui.css 802 to 809).
// As web, the row owns its pin map: a tap opens the shared pin map in kitchen mode (KitchenPin, on the phone's own map, DEC-06)
// over the whole screen; Save location closes it and hands the place up. The row's words come from that save, else one lookup.
import React, { useEffect, useState } from "react";
import { Modal, Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { InkIcon, inkType, useInk, type GoMapProps, type InkTokens } from "@goserve/ui-components";
import { reverseAddress, type PlaceWords } from "@goserve/shared-utils";
import { KitchenPin } from "./KitchenPin";

export type Loc = { lat: number; lng: number; accuracy?: number | null; at?: string | null };

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
export const locationLine = (l: Loc): string =>
  [`${l.lat.toFixed(4)}, ${l.lng.toFixed(4)}`, l.at ? `set ${day(l.at)}` : ""].filter(Boolean).join(" · ");

const DELHI = { lat: 28.6139, lng: 77.209 };   // web's start when the kitchen has no place yet (zoom 12)

export interface KitchenLocationProps {
  loc: Loc | null;
  name: string;
  pins: string[];
  onChange: (l: Loc) => void;
  /** Address words for the pin, when already known (no lookup then). */
  address?: string | null;
  /** The pin map is open (previews). */
  open?: boolean;
  map?: React.ComponentType<GoMapProps>;
  reverse?: (p: { lat: number; lng: number }) => Promise<PlaceWords | null>;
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

export function KitchenLocation({ loc, name, pins, onChange, address = null, open: startOpen = false, map, reverse = reverseAddress, inForm = false }: KitchenLocationProps) {
  const { tokens } = useInk();
  const s = locLayout(tokens);
  const [open, setOpen] = useState(startOpen);
  const key = loc ? `${loc.lat},${loc.lng}` : "";
  const [said, setSaid] = useState<{ key: string; words: string } | null>(address && loc ? { key, words: address } : null);
  useEffect(() => {   // the words of the pin: from the save just made, else one lookup
    if (!loc || said?.key === key) return;
    let gone = false;
    void reverse(loc).then((w) => { if (!gone && w) setSaid({ key, words: w.address }); }).catch(() => undefined);
    return () => { gone = true; };
  }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  const title = !loc ? "Set the location" : said?.key === key ? said.words.split(",").slice(0, 2).join(",").trim() : "Pinned on the map";
  return (
    <View style={[s.field as ViewStyle, inForm && (s.fieldForm as ViewStyle)]}>
      <Text style={s.label as TextStyle}>Location</Text>
      <Pressable style={s.row as ViewStyle} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Location: ${title}`} testID="location-row">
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
      <Modal visible={open} animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setOpen(false)}>
        <KitchenPin start={loc ?? DELHI} zoom={loc ? 17 : 12} kicker={`Location of ${name.trim() || "the kitchen"}`} pins={pins} map={map}
          onBack={() => setOpen(false)}
          onPoint={({ at, words }) => {
            setOpen(false);
            if (words) setSaid({ key: `${at.lat},${at.lng}`, words: words.address });
            onChange({ lat: at.lat, lng: at.lng, accuracy: null, at: new Date().toISOString() });
          }} />
      </Modal>
    </View>
  );
}

export default KitchenLocation;
