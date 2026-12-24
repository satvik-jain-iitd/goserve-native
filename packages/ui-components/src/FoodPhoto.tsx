// The photo box of a question page (card P 2.3): web ui/Ask.tsx 8 to 21 and look.css 42 to 44, 94 to 100 at b91fcdf.
// The picture keeps its size when the answer grows: only less of it shows. The app gives the picture; none lives here.
import React, { useState } from "react";
import { Image, View, useWindowDimensions, type ImageSourcePropType, type ViewStyle } from "react-native";
import { shortPage } from "./Ask";
import { useInk, type InkTokens } from "./InkTheme";

export type Food = "tadka" | "roti" | "tray" | "dal";
/** Where each picture is held when it is cut, in percent across and down (web's CROP). All four are 720 x 900. */
export const CROP: Record<Food, readonly [number, number]> = { tadka: [50, 50], roti: [50, 62], tray: [50, 50], dal: [42, 60] };

type Box = { width: number; height: number };

/** The tall page's least picture height (web look.css 43). */
const TALL = 716;

/**
 * The picture's own box, from the photo box's top left. On a tall page it covers at least 716 (web holds 716 also
 * on a taller phone, so a dark strip shows there; here it fills). On a short page it covers the box itself (look.css 99;
 * deep: at least 440).
 */
export function photoPlace({ food, width, height, short, deep }: Box & { food: Food; short: boolean; deep?: boolean }) {
  const covered = short ? (deep ? Math.max(height, 440) : height) : Math.max(TALL, height);
  const scale = Math.max(width / 720, covered / 900);
  const w = 720 * scale;
  const h = 900 * scale;
  const [across, down] = CROP[food];
  return { left: (width - w) * across / 100, top: (covered - h) * down / 100, width: w, height: h };
}

/** The box before its own `onLayout` has answered: the page less the rest (card P 2.3: 275 short, 199 tall). */
export const firstBox = (page: Box, gutter: number): Box => ({
  width: page.width - 2 * gutter,
  height: shortPage(page.height) ? page.height - 275 : Math.max(TALL, page.height - 199),
});

export function foodPhotoLayout(tokens: InkTokens) {
  const corner = tokens.size.radiusCard;
  // look.css 42: the free room, 14 above and under, corner 10, the dark ground and the photo shadow.
  const box: ViewStyle = { flex: 1, marginVertical: 14, borderRadius: corner, backgroundColor: "#1b1a17", boxShadow: [...tokens.shadow.shadowPhoto] };
  const cut: ViewStyle = { flex: 1, borderRadius: corner, overflow: "hidden" };
  const fill: ViewStyle = { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 };
  return { box, cut, fill };
}

export const FoodPhoto: React.FC<{
  source: ImageSourcePropType;
  food: Food;
  /** The place page's photo goes on below a short box. */
  deep?: boolean;
  /** A CSS gradient drawn over the picture. */
  shade?: string;
  children?: React.ReactNode;
  testID?: string;
}> = ({ source, food, deep, shade, children, testID }) => {
  const { tokens } = useInk();
  const page = useWindowDimensions();
  const [seen, setSeen] = useState<Box | null>(null);
  const s = foodPhotoLayout(tokens);
  const box = seen ?? firstBox(page, tokens.size.gutter);
  const place = photoPlace({ food, ...box, short: shortPage(page.height), deep });
  return (
    <View testID={testID} style={s.box} aria-hidden importantForAccessibility="no-hide-descendants">
      <View style={s.cut} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setSeen({ width, height }); }}>
        <Image source={source} fadeDuration={0} style={{ position: "absolute", ...place }} />
        {shade ? <View style={[s.fill, { backgroundImage: shade }]} /> : null}
        {children}
      </View>
    </View>
  );
};
