// The kitchen photos (card P 2.9, CR-0051): web ui/Reel.tsx, look.css 42, 107 to 123, 294 to 298 and ui.css 130 at b91fcdf.
// It stands still here: one photo, bars empty. The motion is P-18. The app gives the pictures; none lives here.
import React, { useState } from "react";
import { Image, Text, View, type ImageSourcePropType, type ImageStyle, type LayoutChangeEvent, type TextStyle, type ViewStyle } from "react-native";
import { LETTER_CAP } from "./Ask";
import { foodPhotoLayout, type Food } from "./FoodPhoto";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

export type Slide = { food?: Food; source: ImageSourcePropType; line: string; under: string };
export const KITCHEN_LINES: readonly { food: Food; line: string; under: string }[] = [
  { food: "tadka", line: "Tadka, the moment you order", under: "Cooked fresh in a kitchen near you" },
  { food: "roti", line: "Rotis, puffed on the flame", under: "Made when you order, not before" },
  { food: "dal", line: "Dal, poured hot", under: "Packed while it is still steaming" },
  { food: "tray", line: "Packed, and on its way", under: "Hot at your door" },   // web 2a02ee9: no minutes
];
export const kitchenSlides = (pics: Record<Food, ImageSourcePropType>): Slide[] => KITCHEN_LINES.map((l) => ({ ...l, source: pics[l.food] }));
export const SLIDE_MS = 3200;
export const FADE_MS = 700;
/** The next photo that has arrived, after `at`; `at` itself when no other has. */
export function nextSlide(at: number, here: readonly boolean[]): number {
  for (let k = 1; k < here.length; k++) { const i = (at + k) % here.length; if (here[i]) return i; }
  return at;
}

/** `tight` is a box under 170 tall (CR-0051): smaller words, no second line. */
export function reelLayout(tokens: InkTokens, { banner, tight }: { banner?: boolean; tight?: boolean } = {}) {
  const photoBox = foodPhotoLayout(tokens);
  const night = tokens.theme === "night";
  // The banner: no margin, no shadow (look.css 295); its Night ground is web's blue grey (look.css 292 at 2a02ee9).
  const box: ViewStyle = banner ? { ...photoBox.box, marginVertical: 0, boxShadow: undefined, ...(night ? { backgroundColor: "#5e6b88" } : null) } : photoBox.box;
  const cap: ViewStyle = {
    position: "absolute", left: 0, right: 0, bottom: 0,
    paddingTop: tight ? 26 : 48, paddingHorizontal: tight ? 12 : 16, paddingBottom: tight ? 22 : 28,
    backgroundImage: "linear-gradient(to top, rgba(20, 16, 10, 0.78), rgba(20, 16, 10, 0))",   // look.css 112
  };
  // look.css 112 and 113 (words), 123 (a low box).
  const line: TextStyle = { ...(tight ? inkType("display", 700, 15, 18) : inkType("display", 700, 20, 24)), color: "#ffffff" };
  const under: TextStyle = { ...inkType("body", 500, 13, 17), color: "rgba(255, 255, 255, 0.9)", marginTop: 4 };
  // look.css 115 to 118, 297, 298.
  const bars: ViewStyle = { position: "absolute", left: 12, right: 12, bottom: banner ? 10 : 12, flexDirection: "row", gap: 6 };
  const bar: ViewStyle = { flex: 1, height: 3, borderRadius: 2, overflow: "hidden", backgroundColor: banner ? "rgba(255, 255, 255, 0.4)" : "rgba(255, 255, 255, 0.35)" };
  const fill: ViewStyle = { height: 3, width: 0, backgroundColor: tokens.color.warmYellow };
  // ui.css 130 and look.css 296.
  const mark: ViewStyle = { position: "absolute", left: 12, top: 12, backgroundColor: tokens.color.warmYellow, paddingVertical: 3, paddingHorizontal: 8 };
  const markWords: TextStyle = { ...inkType("display", 800, 12, 15.6), letterSpacing: 0.72, color: tokens.color.mdOnTertiary };
  return { box, cut: photoBox.cut, photo: photoBox.fill as ImageStyle, cap, line, under, bars, bar, fill, past: { width: "100%" } as ViewStyle, mark, markWords };
}

export const Reel: React.FC<{
  slides: Slide[];
  run?: boolean;
  /** The screen's own words in the caption's place. */
  cap?: React.ReactNode;
  from?: Food;
  /** A small yellow word on photo 1. */
  mark?: string;
  /** The menu's look: no shadow, no margin. */
  banner?: boolean;
  style?: ViewStyle;
  onLayout?: (e: LayoutChangeEvent) => void;
  testID?: string;
}> = ({ slides, cap, from, mark, banner, style, onLayout, testID }) => {
  const { tokens } = useInk();
  const [tight, setTight] = useState(false);
  const s = reelLayout(tokens, { banner, tight });
  const at = Math.max(0, from ? slides.findIndex((p) => p.food === from) : 0);
  const slide = slides[at];
  return (
    <View testID={testID} style={[s.box, style]} aria-hidden={cap ? undefined : true} importantForAccessibility={cap ? "auto" : "no-hide-descendants"}
      onLayout={(e) => { setTight(e.nativeEvent.layout.height < 170); onLayout?.(e); }}>
      <View style={s.cut}>
        {slide ? <Image source={slide.source} resizeMode="cover" fadeDuration={0} style={s.photo} /> : null}
        {/* Drawn as web's layers: the bars (z 2), over them the caption's fade (z 3), the mark on top. */}
        {slides.length > 1 ? (
          <View style={s.bars} aria-hidden>
            {slides.map((_, i) => <View key={i} style={s.bar}><View style={[s.fill, i < at ? s.past : null]} /></View>)}
          </View>
        ) : null}
        {cap ?? (slide?.line || slide?.under ? (
          <View style={s.cap}>
            <Text style={s.line} textBreakStrategy="balanced" maxFontSizeMultiplier={LETTER_CAP}>{slide.line}</Text>
            {slide.under && !tight ? <Text style={s.under} textBreakStrategy="balanced" maxFontSizeMultiplier={LETTER_CAP}>{slide.under}</Text> : null}
          </View>
        ) : null)}
        {mark && at === 0 ? <View style={s.mark}><Text style={s.markWords} numberOfLines={1} maxFontSizeMultiplier={LETTER_CAP}>{mark}</Text></View> : null}
      </View>
    </View>
  );
};
