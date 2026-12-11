// 12-S14: the photo of the packed bag on the customer's order. QA's pick (12 Dec): one photo, the newest, with the line
// "Packed at" and the time it was packed (a time in the past may show a clock, owner rule 30). No photo draws nothing.
// The small form sits beside the A5 tag "Something was missing". The links come from readOrderPackPhotos (12-S12).
import React from "react";
import { Image, Text, View, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";
import type { liveBrain } from "@goserve/api-client";
import { inkType, useInk, type InkTokens } from "@goserve/ui-components";

const IST_MIN = 330;   // India is a fixed 330 minutes ahead, as liveAdmin.ts istDayStart

/** "12:30 pm" in India time, the app's clock words (PlacedScreen clock12). */
export function packedAt(iso: string): string {
  const d = new Date(Date.parse(iso) + IST_MIN * 60_000);
  const h = d.getUTCHours(), m = d.getUTCMinutes();
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export const packLayout = ({ color, size }: InkTokens) =>
  ({
    card: { gap: 8, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.card },
    big: { width: "100%", aspectRatio: 4 / 3, borderRadius: size.radiusS, backgroundColor: color.mdSurfaceVariant },
    smallRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    small: { width: 64, height: 64, borderRadius: size.radiusS, backgroundColor: color.mdSurfaceVariant },
    line: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
  }) as const;

export function PackPhotoCard({ photos, showBesideTag = false }: { photos: liveBrain.PackPhotoView[] | null; showBesideTag?: boolean }) {
  const { tokens } = useInk();
  if (!photos || photos.length === 0) return null;
  const s = packLayout(tokens);
  const p = photos.reduce((a, b) => (Date.parse(b.takenAt) > Date.parse(a.takenAt) ? b : a));
  const line = <Text style={s.line as TextStyle}>{`Packed at ${packedAt(p.takenAt)}`}</Text>;
  const img = (style: ImageStyle, id: string) => <Image source={{ uri: p.url }} style={style} resizeMode="cover" accessibilityLabel="Photo of your packed bag" testID={id} />;
  return showBesideTag
    ? <View style={s.smallRow as ViewStyle}>{img(s.small as ImageStyle, "pack-photo-small")}{line}</View>
    : <View style={s.card as ViewStyle}>{img(s.big as ImageStyle, "pack-photo-big")}{line}</View>;
}
