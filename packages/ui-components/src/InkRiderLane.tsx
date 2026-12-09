// Web's rider lane (stories 1381 and 1384, boards A1d and A1e): a rider on a moving road, under the pin on the customer's
// first-open step. Web: lane() in app/src/screens/AreaScreen.tsx and ui.css 1056 to 1078 at 62d2cf4.
//   in:   he rides in once from the left (1.2 s) and waits     wait: he waits     out: he rides out to the right (0.8 s)
// The wheels (0.5 s a turn), the road (0.45 s a dash) and the wind (0.9 s a gust) move while he is on screen.
// With motion off (the phone's setting, or InkMotion still) nothing moves, he stands in the centre and the wind is not drawn.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, View, type ViewStyle } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useInk, type InkTokens } from "./InkTheme";
import { useInkMotion } from "./InkMotion";

/** Web's numbers for the lane, so a test can hold them. Sizes are dp, times are ms. */
export const laneLayout = ({ color }: InkTokens) =>
  ({
    lane: { height: 52, overflow: "hidden" },
    // .ui-lane-road: 2 high, 2 above the lane's foot; dashes of 10 with gaps of 8, in the hairline colour
    road: { position: "absolute", left: 0, bottom: 2, height: 2, flexDirection: "row" },
    dash: { width: 10, height: 2, marginRight: 8, backgroundColor: color.mdOutlineVariant },
    // .ui-ride: 53 x 44, 3 above the lane's foot, centred
    ride: { position: "absolute", bottom: 3, width: 53, height: 44 },
    wind: { position: "absolute", left: -28, top: 0, width: 26, height: 44 },
    rider: color.mdPrimary,
    windColor: color.mdOutlineVariant,
    box: color.limeSoft,
    wheel: color.mdSurface,
  }) as const;

export const laneMotion = {
  rideIn: { from: -220, duration: 1200, easing: [0.2, 0.7, 0.3, 1] },
  rideOut: { to: 240, duration: 800, easing: [0.6, 0, 0.9, 0.5] },
  road: { by: -18, duration: 450 },
  wheel: { duration: 500 },
  gust: { from: 8, to: -10, clearUntil: 0.3, duration: 900, delays: [0, 300, 600] },
} as const;

export interface InkRiderLaneProps {
  how: "in" | "wait" | "out";
  /** Called once when the ride in has ended (at once when nothing moves). Web shows the screen's buttons then. */
  onStopped?: () => void;
  /** Called once when the ride out has ended (at once when nothing moves). */
  onLeft?: () => void;
  style?: ViewStyle;
  testID?: string;
}

const WIND = ["M12 9h10", "M6 21h14", "M13 31h8"];
// One wheel, in the rider drawing's own units (48 x 40 drawn at 53 x 44): a 5 circle and a cross, drawn in a 14 box.
const SX = 53 / 48, SY = 44 / 40, WHEEL_BOX = 14;

export const InkRiderLane: React.FC<InkRiderLaneProps> = ({ how, onStopped, onLeft, style, testID = "rider-lane" }) => {
  const { tokens } = useInk();
  const { still } = useInkMotion();
  const s = useMemo(() => laneLayout(tokens), [tokens]);
  const [width, setWidth] = useState(334);
  const [calm, setCalm] = useState(still);   // true: nothing moves
  const [asked, setAsked] = useState(still);   // the phone's own setting has been read
  const rideX = useRef(new Animated.Value(how === "in" && !still ? laneMotion.rideIn.from : 0)).current;
  const road = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const gusts = useRef(WIND.map(() => new Animated.Value(-1))).current;   // -1: its turn has not come, drawn as it is
  const stopped = useRef(onStopped); stopped.current = onStopped;
  const left = useRef(onLeft); left.current = onLeft;

  useEffect(() => {
    if (still) { setCalm(true); setAsked(true); return; }
    let gone = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => { if (!gone) { setCalm(reduce); setAsked(true); } }).catch(() => { if (!gone) { setCalm(true); setAsked(true); } });
    return () => { gone = true; };
  }, [still]);

  // The road, the wheels and the wind, for as long as he is on screen.
  useEffect(() => {
    if (!asked || calm) return;
    const loop = (v: Animated.Value, duration: number) => Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }));
    const loops = [loop(road, laneMotion.road.duration), loop(spin, laneMotion.wheel.duration)];
    loops.forEach((l) => l.start());
    const timers = gusts.map((g, i) => setTimeout(() => { g.setValue(0); const l = loop(g, laneMotion.gust.duration); loops.push(l); l.start(); }, laneMotion.gust.delays[i]));
    return () => { timers.forEach(clearTimeout); loops.forEach((l) => l.stop()); };
  }, [asked, calm, gusts, road, spin]);

  // The ride itself.
  useEffect(() => {
    if (!asked) return;
    if (how === "wait") { rideX.setValue(0); return; }
    if (calm) { rideX.setValue(0); (how === "in" ? stopped : left).current?.(); return; }
    const m = how === "in" ? laneMotion.rideIn : laneMotion.rideOut;
    rideX.setValue(how === "in" ? laneMotion.rideIn.from : 0);
    let done = false;
    const end = () => { if (!done) { done = true; (how === "in" ? stopped : left).current?.(); } };
    const [a, b, c, d] = m.easing;
    const ride = Animated.timing(rideX, { toValue: how === "in" ? 0 : laneMotion.rideOut.to, duration: m.duration, easing: Easing.bezier(a, b, c, d), useNativeDriver: true });
    ride.start(end);
    const late = setTimeout(end, m.duration + 500);   // web: a phone that never says the motion ended still moves on
    return () => { done = true; clearTimeout(late); ride.stop(); };
  }, [asked, calm, how, rideX]);

  const dashes = Math.ceil((width + 18) / 18) + 1;
  const wheel = (cx: number) => (
    <Animated.View
      key={cx}
      style={{ position: "absolute", left: cx * SX - (WHEEL_BOX * SX) / 2, top: 32 * SY - (WHEEL_BOX * SY) / 2, width: WHEEL_BOX * SX, height: WHEEL_BOX * SY, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }}
    >
      <Svg width={WHEEL_BOX * SX} height={WHEEL_BOX * SY} viewBox={`${-WHEEL_BOX / 2} ${-WHEEL_BOX / 2} ${WHEEL_BOX} ${WHEEL_BOX}`} fill="none" stroke={s.rider} strokeLinecap="round" strokeLinejoin="round">
        <Circle cx={0} cy={0} r={5} fill={s.wheel} strokeWidth={1.8} />
        <Path d="M-3.2 0h6.4M0 -3.2v6.4" strokeWidth={1.2} />
      </Svg>
    </Animated.View>
  );

  return (
    <View testID={testID} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[s.lane as ViewStyle, style]}>
      <Animated.View style={[s.road as ViewStyle, { width: dashes * 18, transform: [{ translateX: road.interpolate({ inputRange: [0, 1], outputRange: [0, laneMotion.road.by] }) }] }]}>
        {Array.from({ length: dashes }, (_, i) => <View key={i} style={s.dash} />)}
      </Animated.View>
      <Animated.View testID={`${testID}-ride`} style={[s.ride as ViewStyle, { left: width / 2 - 26.5, transform: [{ translateX: rideX }] }]}>
        {!calm && WIND.map((d, i) => (
          <Animated.View
            key={d}
            style={[s.wind as ViewStyle, {
              opacity: gusts[i].interpolate({ inputRange: [-1, -0.001, 0, laneMotion.gust.clearUntil, 1], outputRange: [1, 1, 0, 1, 0] }),
              transform: [{ translateX: gusts[i].interpolate({ inputRange: [-1, -0.001, 0, 1], outputRange: [0, 0, laneMotion.gust.from, laneMotion.gust.to] }) }],
            }]}
          >
            <Svg width={26} height={44} viewBox="0 0 26 44" fill="none" stroke={s.windColor} strokeWidth={1.8} strokeLinecap="round"><Path d={d} /></Svg>
          </Animated.View>
        ))}
        <Svg width={53} height={44} viewBox="0 0 48 40" fill="none" stroke={s.rider} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: 0, top: 0 }}>
          <Rect x={3} y={11} width={11} height={11} rx={1.5} fill={s.box} />
          <Circle cx={22} cy={6.5} r={3.5} />
          <Path d="M21 11l-2 12" />
          <Path d="M21 13.5l10 4.5" />
          <Path d="M19 23l7 1 1 7" />
          <Path d="M8 24h13" />
          <Path d="M10 32l3-8" />
          <Path d="M15 32h12l5-14" />
          <Path d="M29.5 18h5.5" />
          <Path d="M33 18l5 14" />
        </Svg>
        {wheel(10)}
        {wheel(38)}
      </Animated.View>
    </View>
  );
};
