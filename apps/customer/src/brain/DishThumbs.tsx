// 11-S17: a thumbs up or down for each dish, inside the "How was it?" card. QA's pick (12 Dec): one row per dish, two
// 44 px icon buttons at the right, a pressed state, skippable. The card saves each tap at once, as its stars do, so there
// is no Send: a pick sends one line for that dish only (saveDishThumbs, 11-S24); an unpick sends nothing. A failed save
// is quiet: the order's own rating is saved on its own path, and no error shows.
import React from "react";
import { Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { liveBrain } from "@goserve/api-client";
import { inkType, useInk, type InkTokens } from "@goserve/ui-components";

export type Dish = { id: string; name: string };
type Save = (orderId: string, picks: readonly { dishId: string; liked: boolean }[]) => Promise<true | null>;

/** The dish's pick after a tap: the same thumb again unpicks it (null). */
export const thumbTap = (picks: Record<string, boolean>, dishId: string, liked: boolean): boolean | null => (picks[dishId] === liked ? null : liked);

/** Sends one line for a pick, nothing for an unpick; never throws, the answer is not shown. */
export async function sendThumb(orderId: string, dishId: string, liked: boolean | null, save: Save = liveBrain.saveDishThumbs): Promise<void> {
  if (liked === null) return;
  await save(orderId, [{ dishId, liked }]).catch(() => null);
}

const UP = "M7 10v11M7 10l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.1 21H7M7 10H4a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3";

export const thumbLayout = ({ color, size }: InkTokens) =>
  ({
    ask: { paddingHorizontal: size.space4, paddingTop: 12, paddingBottom: 4, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    row: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 52, paddingLeft: size.space4, paddingRight: 6, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant },
    name: { flex: 1, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    thumb: { width: size.tap, height: size.tap, borderRadius: size.radiusS, alignItems: "center", justifyContent: "center" },
    thumbOn: { backgroundColor: color.mdPrimary },
  }) as const;

export function DishThumbs({ dishes, picks, onPick }: { dishes: Dish[]; picks: Record<string, boolean>; onPick: (dishId: string, liked: boolean | null) => void }) {
  const { tokens } = useInk();
  const s = thumbLayout(tokens);
  if (dishes.length === 0) return null;
  const thumb = (d: Dish, liked: boolean) => {
    const on = picks[d.id] === liked;
    return (
      <Pressable key={String(liked)} style={({ pressed }) => [s.thumb as ViewStyle, on && (s.thumbOn as ViewStyle), pressed && { transform: [{ scale: 0.92 }] }]}
        accessibilityRole="button" accessibilityLabel={`${d.name}: ${liked ? "Good" : "Not good"}`} accessibilityState={{ selected: on }} aria-selected={on}
        onPress={() => onPick(d.id, thumbTap(picks, d.id, liked))} testID={`thumb-${d.id}-${liked ? "up" : "down"}`}>
        <View style={liked ? undefined : { transform: [{ scaleY: -1 }] }}>
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Path d={UP} fill="none" stroke={on ? tokens.color.mdOnPrimary : tokens.color.deepGreen} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
      </Pressable>
    );
  };
  return (
    <View testID="dish-thumbs">
      <Text style={s.ask as TextStyle}>How was each dish?</Text>
      {dishes.map((d) => (
        <View key={d.id} style={s.row as ViewStyle}>
          <Text style={s.name as TextStyle} numberOfLines={1}>{d.name}</Text>
          {thumb(d, true)}
          {thumb(d, false)}
        </View>
      ))}
    </View>
  );
}
