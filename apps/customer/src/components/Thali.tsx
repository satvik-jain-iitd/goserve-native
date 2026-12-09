// Web's thali (boards O0g-F and SP1, stories 1374 and 1385): a thali with no box that sets itself. The plate turns in, each
// dish pops in after the one before, steam rises; a 6 s loop. Web: app/src/ui/Thali.tsx and ui.css 1004 to 1023 at 62d2cf4.
// The seven pictures are web's own files (byte for byte). With motion off (the phone's setting, or InkMotion still) it
// stands still and whole. The plate carries the picture's name; the dishes and the steam are hidden from screen readers.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Image, View, type ImageStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useInk, useInkMotion } from "@goserve/ui-components";

const PICTURES = {
  p: require("../../assets/brand/thali/p.png"),
  rotis: require("../../assets/brand/thali/rotis.png"),
  rice: require("../../assets/brand/thali/rice.png"),
  dal: require("../../assets/brand/thali/dal.png"),
  paneer: require("../../assets/brand/thali/paneer.png"),
  raita: require("../../assets/brand/thali/raita.png"),
  salad: require("../../assets/brand/thali/salad.png"),
} as const;
type Layer = keyof typeof PICTURES;

/** Web's box: 295 wide to 348 high. On the Welcome screen it is as high as the room left, never over 248. */
export const THALI_RATIO = 295 / 348;
export const THALI_MAX_HEIGHT = 248;

/**
 * Web's keyframes, as the share of the 6 s loop. Every layer ends the same way: whole until 85%, clear from 95%.
 * The plate: clear, 0.55 of its size and turned -25 degrees until 2.5%; whole, 1.03 and straight at 8.33%; settled at 10.83%.
 * A dish: clear and 0.2 of its size until `from`; whole and 1.1 at `peak`; settled at `rest`.
 * The steam: clear and 12 lower until 37.83%; whole and in place at 49.5%.
 */
export const thaliMotion = {
  loop: 6000,
  out: [0.85, 0.95],
  plate: { from: 0.025, peak: 0.0833, rest: 0.1083, small: 0.55, big: 1.03, turn: -25, origin: "50% 58.3%" },
  dishes: {
    rotis: { from: 0.1167, peak: 0.1633, rest: 0.1833, origin: "25.9% 69.1%" },
    rice: { from: 0.1533, peak: 0.2, rest: 0.22, origin: "58.9% 76.6%" },
    dal: { from: 0.19, peak: 0.2367, rest: 0.2567, origin: "34.7% 38.9%" },
    paneer: { from: 0.2267, peak: 0.2733, rest: 0.2933, origin: "65.3% 38.9%" },
    raita: { from: 0.2633, peak: 0.31, rest: 0.33, origin: "78.7% 59.4%" },
    salad: { from: 0.3, peak: 0.3467, rest: 0.3667, origin: "47.3% 57.1%" },
  },
  dish: { small: 0.2, big: 1.1 },
  steam: { from: 0.3783, rest: 0.495, drop: 12 },
} as const;

// CSS eases every step between two keyframes with "ease". One clock runs the whole loop, so each step's curve is
// sampled into the ranges the clock is read through.
const ease = Easing.bezier(0.25, 0.1, 0.25, 1);
const STEPS = 8;
/** Keyframes [share of the loop, value] to the two ranges of an interpolation, each step eased as CSS does. */
export const track = (frames: [number, number][]): { inputRange: number[]; outputRange: number[] } => {
  const inputRange: number[] = [], outputRange: number[] = [];
  const add = (at: number, v: number) => { if (!inputRange.length || at > inputRange[inputRange.length - 1]) { inputRange.push(at); outputRange.push(v); } };
  frames.forEach(([at, v], i) => {
    add(at, v);
    const next = frames[i + 1];
    if (next && next[1] !== v) for (let k = 1; k < STEPS; k++) add(at + ((next[0] - at) * k) / STEPS, v + (next[1] - v) * ease(k / STEPS));
  });
  return { inputRange, outputRange };
};

const { out, plate, dishes, dish, steam } = thaliMotion;
const fade = (from: number, peak: number) => track([[0, 0], [from, 0], [peak, 1], [out[0], 1], [out[1], 0], [1, 0]]);
const size = (from: number, peak: number, rest: number, small: number, big: number) => track([[0, small], [from, small], [peak, big], [rest, 1], [1, 1]]);
const TRACKS = {
  plate: { opacity: fade(plate.from, plate.peak), scale: size(plate.from, plate.peak, plate.rest, plate.small, plate.big), turn: track([[0, plate.turn], [plate.from, plate.turn], [plate.peak, 0], [1, 0]]) },
  dishes: Object.fromEntries(Object.entries(dishes).map(([name, d]) => [name, { opacity: fade(d.from, d.peak), scale: size(d.from, d.peak, d.rest, dish.small, dish.big) }])) as Record<keyof typeof dishes, { opacity: ReturnType<typeof track>; scale: ReturnType<typeof track> }>,
  steam: { opacity: fade(steam.from, steam.rest), drop: track([[0, steam.drop], [steam.from, steam.drop], [steam.rest, 0], [1, 0]]) },
};

const STEAM = [
  "M102.4 95.6 C93.4 81.1 111.4 66.6 102.4 57.9 C96.4 50.7 101.4 43.4 104.4 37.6",
  "M147.6 87.6 C138.6 70.6 156.6 53.6 147.6 43.4 C141.6 34.9 146.6 26.4 149.6 19.6",
  "M192.7 95.6 C183.7 81.1 201.7 66.6 192.7 57.9 C186.7 50.7 191.7 43.4 194.7 37.6",
];
const FILL = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" } as const;

export interface ThaliProps {
  /** The box's height; the width follows (295 to 348). */
  height?: number;
  testID?: string;
}

export const Thali: React.FC<ThaliProps> = ({ height = THALI_MAX_HEIGHT, testID = "thali" }) => {
  const { tokens } = useInk();
  const { still } = useInkMotion();
  const [calm, setCalm] = useState(still);   // true: it stands still and whole
  const clock = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (still) { setCalm(true); return; }
    let gone = false;
    let loop: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (gone) return;
      setCalm(reduce);
      if (reduce) return;
      loop = Animated.loop(Animated.timing(clock, { toValue: 1, duration: thaliMotion.loop, easing: Easing.linear, useNativeDriver: true }));
      loop.start();
    }).catch(() => { if (!gone) setCalm(true); });
    return () => { gone = true; loop?.stop(); };
  }, [clock, still]);

  const moving = useMemo(() => ({
    p: { opacity: clock.interpolate(TRACKS.plate.opacity), transformOrigin: plate.origin, transform: [{ scale: clock.interpolate(TRACKS.plate.scale) }, { rotate: clock.interpolate({ inputRange: TRACKS.plate.turn.inputRange, outputRange: TRACKS.plate.turn.outputRange.map((v) => `${v}deg`) }) }] },
    ...Object.fromEntries(Object.entries(dishes).map(([name, d]) => [name, { opacity: clock.interpolate(TRACKS.dishes[name as keyof typeof dishes].opacity), transformOrigin: d.origin, transform: [{ scale: clock.interpolate(TRACKS.dishes[name as keyof typeof dishes].scale) }] }])),
    steam: { opacity: clock.interpolate(TRACKS.steam.opacity), transform: [{ translateY: clock.interpolate(TRACKS.steam.drop) }] },
  }), [clock]) as Record<Layer | "steam", object>;

  return (
    <View testID={testID} style={{ height, width: height * THALI_RATIO }}>
      {(Object.keys(PICTURES) as Layer[]).map((name) => (
        <Animated.Image
          key={name}
          testID={`${testID}-${name}`}
          source={PICTURES[name]}
          fadeDuration={0}
          resizeMode="contain"
          accessible={name === "p"}
          accessibilityLabel={name === "p" ? "A thali from our kitchen" : undefined}
          accessibilityElementsHidden={name !== "p"}
          importantForAccessibility={name === "p" ? "yes" : "no"}
          style={[FILL as ImageStyle, calm ? null : (moving[name] as ImageStyle)]}
        />
      ))}
      <Animated.View testID={`${testID}-steam`} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[FILL, calm ? null : moving.steam]}>
        <Svg width="100%" height="100%" viewBox="0 0 295 348" fill="none" stroke={tokens.color.mdOutlineVariant} strokeWidth={2.6} strokeLinecap="round">
          {STEAM.map((d) => <Path key={d} d={d} />)}
        </Svg>
      </Animated.View>
    </View>
  );
};
