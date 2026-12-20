// The customer's "Get order alerts" step, state "alerts-ask". Web: app/src/screens/AlertsAsk.tsx and ui.css
// (.ui-slip-why, .ui-bellbadge, .ui-hero-abs, .ui-alert-sample, .ui-slip-later, .ui-await / .ui-arrive).
// Parity pass 1 (docs/parity, 10 Dec 2026): rebuilt from web's rules and measured layout at 62d2cf4, 412 x 915,
// Day and Night (docs/parity/evidence/web/62d2cf4/states/alerts-ask). The record is docs/parity/screens/SCR-C-AlertsAsk.md.
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Text, View, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { InkBadge, InkButton, InkLanding, WEB_TOP, inkType, landingBadge, useInk, useInkMotion, usePageSize, type InkTokens } from "@goserve/ui-components";

export interface AlertsAskScreenProps {
  busy?: boolean;
  /** N-35 (web CR-0028): a set-up that failed after Allow; shown in walnut in the place of the later line. */
  error?: string | null;
  onTurnOn: () => void;
  onNotNow: () => void;
}

// Web's bell (AlertsAsk.tsx): two strokes on a 24 box, round ends.
const Bell: React.FC<{ size: number; stroke: number; color: string }> = ({ size, stroke, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <Path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
  </Svg>
);

/**
 * Where web puts the bell and the sample alert, by the height of the phone (ui.css 899, 1040 to 1047, 1177 to 1184):
 *   - the bell is 96 wide with a 48 icon, 220 from the slip's top; on a phone 760 high or less it is 70 with a 36
 *     icon at 203; at 600 or less it sits at 149
 *   - N-36 (web CR-0030, daf7a671): under 700 the bell (only the bell) sits midway between the two lines, at 138; 149 at 600 or less
 *   - the sample alert sits at 338, at 328 on a phone 820 high or less, and is left out at 760 or less
 * Web measures from the slip's box, which starts 7 below the paper's edge; native's slip starts at the edge with a
 * 1 px line, so 6 is added to web's numbers.
 */
export const alertsAskHero = (screenHeight: number) => {
  const h = screenHeight > 0 ? screenHeight : 915;   // a height not known yet is taken as a tall phone
  const badge = landingBadge(h);
  const bellTop = h <= 600 ? badge.top : h <= 700 ? 138 + WEB_TOP : badge.top;
  return { bellTop, bellSize: badge.size, bellIcon: badge.icon, sampleTop: (h <= 820 ? 328 : 338) + WEB_TOP, sampleShown: h > 760 };
};

/** The screen's styles as plain numbers, so a test can hold them against web's measured values. */
export const alertsAskLayout = ({ color, shadow }: InkTokens) =>
  ({
    // .ui-slip-why: 39, 238.5, 334 x 38 (two lines); Anek Latin 400 at 14 / 18.9
    why: { marginTop: 6, ...inkType("body", 400, 14, 18.9), textAlign: "center", color: color.textMuted },
    hero: { position: "absolute", left: 0, right: 0, alignItems: "center" },
    // .ui-alert-sample: 220 x 52 at 96, 540.5; padding 10 and 14; gap 10; corners 14; a 1 px line; shadow --gs-shadow-s
    sample: {
      flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14,
      backgroundColor: color.raised, borderWidth: 1, borderColor: color.mdOutlineVariant, boxShadow: [...shadow.shadowS],
    },
    tile: { width: 28, height: 28, borderRadius: 8, backgroundColor: color.mdPrimary, alignItems: "center", justifyContent: "center" },
    from: { ...inkType("mono", 400, 10, 12.5), letterSpacing: 0.4, color: color.textMuted },
    said: { ...inkType("body", 600, 14, 17.5), color: color.inkGreen },
    foot: { marginTop: "auto" },
    // .ui-slip-later: 39, 722, 334 x 18; Anek Latin 400 at 13 / 18.2; the first button starts 8 below it
    later: { marginBottom: 8, ...inkType("body", 400, 13, 18.2), textAlign: "center", color: color.textMuted },
    // web .ui-slip-later.ui-slip-error (CR-0028, daf7a671): the later line's place, 14, in the colour that warns
    error: { marginBottom: 8, ...inkType("body", 400, 14, 18.2), textAlign: "center", color: color.mdError },
    gap: { height: 12 },
  }) as const;

// Web: ui-alert-drop, 450 ms, cubic-bezier(.2, .7, .2, 1), after 600 ms; from 14 above and clear, to its place.
const DROP = { delay: 600, duration: 450, easing: Easing.bezier(0.2, 0.7, 0.2, 1), from: -14 };
// Web: ui-fade-in on .ui-arrive, 250 ms, ease-out.
const ARRIVE = { duration: 250, easing: Easing.bezier(0, 0, 0.58, 1) };

export const AlertsAskScreen: React.FC<AlertsAskScreenProps> = ({ busy = false, error = null, onTurnOn, onNotNow }) => {
  const { tokens } = useInk();
  const { height } = usePageSize();   // the page between the phone's bars, as web's rules mean it
  const s = alertsAskLayout(tokens);
  const hero = alertsAskHero(height);
  const { still } = useInkMotion();
  const drop = useRef(new Animated.Value(still ? 1 : 0)).current;
  const arrive = useRef(new Animated.Value(still ? 1 : 0)).current;
  // Web (story 1524): the two buttons show when the sample alert has landed; their space is kept until then.
  const [landed, setLanded] = useState(still);

  useEffect(() => {
    let gone = false;
    // Web's .ui-arrive: the buttons fade in over 250 ms (ease-out); with motion off they are simply there.
    const show = (fade: boolean) => {
      if (gone) return;
      setLanded(true);
      if (fade) Animated.timing(arrive, { toValue: 1, duration: ARRIVE.duration, easing: ARRIVE.easing, useNativeDriver: true }).start();
      else arrive.setValue(1);
    };
    const atOnce = () => { drop.setValue(1); show(false); };
    if (still) { atOnce(); return; }
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (gone) return;
      if (reduce) { atOnce(); return; }                   // web: no motion when the phone asks for less
      if (!hero.sampleShown) { show(true); return; }      // a short phone has no sample alert to wait for
      // The buttons come when the drop ends, however it ends (web waits for the motion's own end, never a second clock).
      Animated.timing(drop, { toValue: 1, delay: DROP.delay, duration: DROP.duration, easing: DROP.easing, useNativeDriver: true }).start(() => show(true));
    }).catch(atOnce);
    return () => { gone = true; };
  }, [arrive, drop, hero.sampleShown, still]);

  return (
    <InkLanding title="Get order alerts" label="Order alerts" hero testID="alerts-ask">
      <Text style={s.why} textBreakStrategy="balanced">We tell you when your food leaves the kitchen and when it is at your door.</Text>

      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.hero as ViewStyle, { top: hero.bellTop }]}>
        {/* .ui-bellbadge: a round soft-lime disc; the bell's colour is InkBadge's (Night differs from web by the owner's rule, DEC-25) */}
        <InkBadge testID="alerts-bell" size={hero.bellSize}>
          {(mark) => <Bell size={hero.bellIcon} stroke={1.8} color={mark.color} />}
        </InkBadge>
      </View>
      {hero.sampleShown && (
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.hero as ViewStyle, { top: hero.sampleTop }]}>
          <Animated.View
            testID="alerts-sample"
            style={[s.sample as ViewStyle, { opacity: drop, transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [DROP.from, 0] }) }] }]}
          >
            <View style={s.tile}><Bell size={16} stroke={2.2} color={tokens.color.mdOnPrimary} /></View>
            <View>
              <Text style={s.from}>GOSERVE · now</Text>
              <Text style={s.said}>Your rider is at your door.</Text>
            </View>
          </Animated.View>
        </View>
      )}

      <View style={s.foot}>
        {error ? <Text testID="alerts-error" accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{error}</Text>
          : <Text style={s.later}>You can turn this on later in settings.</Text>}
        <Animated.View style={{ opacity: arrive }}>
          <InkButton testID="alerts-not-now-button" variant="ghost" label="I'll check the app myself" resting={busy} waiting={!landed} onPress={onNotNow} />
          <View style={s.gap} />
          <InkButton testID="alerts-turn-on-button" label="Turn on alerts" busy={busy} busyLabel="Turning on alerts" waiting={!landed} onPress={onTurnOn} />
        </Animated.View>
      </View>
    </InkLanding>
  );
};
