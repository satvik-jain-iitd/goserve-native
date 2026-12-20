// Card CR-0024 (design review G-02, owner 10 Dec 2026): the shared scroll cue, port of web lib/scrollEdges.ts and ui.css .ui-cue (8028c403).
// Wrap any ScrollView or FlatList: <ScrollCue>{(bind) => <ScrollView {...bind}>...</ScrollView>}</ScrollCue>. The wrapper takes the list's place
// (flex 1); the cue lies over the list's own visible end, which is where the list meets the foot, a bar or the page.
// While 48 dp or more is below: a 12 dp shadow on that end; on open also "See below" (36 dp, the colour of what it meets) until the first scroll.
// A tap scrolls to `target` (in the list's own place, from a child's onLayout), else to the first of `items` under the strip, else one screen down.
// lift: a bar that lies over the list's end (the customer tab bar); the cue sits on it. off: an open sheet or the pin map is over the list. again: change it (the kitchen's new order below the edge) and See below comes back.
// Reduce motion: the tap jumps instead of gliding; the cue still shows.
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, Text, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";
import { CUE_H, SHADOW_H, cueAgain, cueLaid, cueScroll, cueShow, cueStart, cueTap, type Span } from "./scrollEdges";

/** web .ui-cue-strip and .ui-cue-shadow. dark: the shadow's strength at its foot and 4 dp up (Day 0.13 / 0.05, Night 0.55 / 0.22). */
export const cueLayout = ({ theme, color }: InkTokens, meets: string) => ({
  shadow: { position: "absolute", left: 0, right: 0, height: SHADOW_H },
  dark: theme === "night" ? [0.55, 0.22] : [0.13, 0.05],
  // border-top: 1 px of --md-outline at 35% (0x59)
  strip: { position: "absolute", left: 0, right: 0, bottom: 0, height: CUE_H, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: meets, borderTopWidth: 1, borderTopColor: `${color.mdOutline}59` },
  words: { ...inkType("body", 600, 15, 15), color: color.mdPrimary },
}) as const;

export interface ScrollCueBind {
  ref: React.MutableRefObject<any>;
  onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onLayout: (e: LayoutChangeEvent) => void;
  onContentSizeChange: (w: number, h: number) => void;
  scrollEventThrottle: number;
}

export interface ScrollCueProps {
  children: (bind: ScrollCueBind) => React.ReactNode;
  /** The colour of what the list meets at its end (the foot, a bar); the page colour when not given. */
  meets?: string;
  target?: Span | null;
  items?: Span[];
  off?: boolean;
  again?: unknown;
  /** dp of the list's own end that a bar lies over (the customer tab bar, a floating foot): the cue sits on top of it. */
  lift?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const ScrollCue: React.FC<ScrollCueProps> = ({ children, meets, target = null, items, off = false, again, lift = 0, style, testID = "scroll-cue" }) => {
  const { tokens } = useInk();
  const s = cueLayout(tokens, meets ?? tokens.color.mdBackground);
  const [m, setM] = useState(cueStart);
  const [still, setStill] = useState(false);
  const ref = useRef<any>(null);
  const first = useRef(true);
  useEffect(() => {
    let gone = false;
    AccessibilityInfo.isReduceMotionEnabled?.().then((r) => { if (!gone) setStill(r); }).catch(() => undefined);
    return () => { gone = true; };
  }, []);
  useEffect(() => { if (first.current) first.current = false; else setM(cueAgain); }, [again]);
  const show = cueShow(m, off);
  const bind: ScrollCueBind = {
    ref,
    onScroll: (e) => { const y = e.nativeEvent.contentOffset.y; setM((p) => cueScroll(p, y)); },
    onLayout: (e) => { const h = e.nativeEvent.layout.height; setM((p) => cueLaid(p, h, p.content)); },
    onContentSizeChange: (_w, h) => setM((p) => cueLaid(p, p.view, h)),
    scrollEventThrottle: 16,
  };
  const tap = () => {
    const y = Math.min(cueTap({ ...m, view: m.view - lift }, target, items), Math.max(0, m.content - m.view));
    setM((p) => ({ ...p, scrolled: true }));
    const r = ref.current;
    if (r?.scrollTo) r.scrollTo({ y, animated: !still });
    else r?.scrollToOffset?.({ offset: y, animated: !still });
  };
  const [a0, a1] = s.dark;
  return (
    <View style={[{ flex: 1 }, style]} testID={testID}>
      {children(bind)}
      {show.shadow && (
        <View pointerEvents="none" style={[s.shadow as ViewStyle, { bottom: lift + (show.strip ? CUE_H : 0) }]} testID={`${testID}-shadow`}>
          <Svg width="100%" height={SHADOW_H}>
            <Defs>
              <LinearGradient id="cue" x1="0" y1="1" x2="0" y2="0">
                <Stop offset="0" stopColor="#000" stopOpacity={a0} />
                <Stop offset={4 / SHADOW_H} stopColor="#000" stopOpacity={a1} />
                <Stop offset="1" stopColor="#000" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height={SHADOW_H} fill="url(#cue)" />
          </Svg>
        </View>
      )}
      {show.strip && (
        <Pressable style={[s.strip as ViewStyle, { bottom: lift }]} onPress={tap} accessibilityRole="button" accessibilityLabel="See below" testID={`${testID}-strip`}>
          <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M6 9l6 6 6-6" fill="none" stroke={tokens.color.mdPrimary} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></Svg>
          <Text style={s.words}>See below</Text>
        </Pressable>
      )}
    </View>
  );
};
