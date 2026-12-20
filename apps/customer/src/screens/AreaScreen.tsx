// The first question of the customer app: where does the food go? States "first-open-ask" and the wait after the first
// Save address. Web: app/src/screens/AreaScreen.tsx and ui.css (.ui-landing, .ui-pinbadge, .ui-lane, .ui-loc-note) at 62d2cf4.
// Parity pass 1 (docs/parity, 10 Dec 2026): rebuilt from web's rules and measured layout, 412 x 915, Day and Night
// (docs/parity/evidence/web/62d2cf4/states/first-open-ask). The record is docs/parity/screens/SCR-C-AreaScreen.md.
//
// Ask: "Use my current location" opens the pin map at the phone. When the phone does not give its place, a true line says
// why (bug 1526) and the filled button says "Try again"; the two buttons never swap and keep their box (story 1998).
// When the kitchen of a place could not be read, the same box says so and the filled button is "Try again".
// Finding: the first Save address; the rider waits, then rides out, then onLeft.
import React, { useEffect, useState } from "react";
import { Animated, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { InkBadge, InkButton, InkLanding, InkRiderLane, WEB_TOP, inkType, landingBadge, landingSlipHeight, useInk, useInkArrive, usePageSize, type InkTokens } from "@goserve/ui-components";
import { apiClient } from "@goserve/api-client";
import { currentPlace, locLine, locWhy, type LocWhy, type Place } from "../lib/addresses";

export interface AreaScreenProps {
  error?: string | null;      // the kitchen of the place could not be read
  busy?: boolean;             // that read is running again
  onRetry?: () => void;
  onMap: (at: Place) => void; // the pin map at the phone
  onSearch: () => void;
  /** The first Save address: the kitchen is being found. leaving (the default): it was found, the rider rides out, then onLeft. */
  finding?: { leaving?: boolean; onLeft: () => void; onRetry?: () => void };   // onRetry (N-38, CR-0034): reads the kitchens again after a stall
  locate?: () => Promise<Place>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export type AreaBtn = { label: string; act: "search" | "locate" | "retry"; busy: boolean; resting: boolean };
/**
 * The line and the two buttons of the ask, for each state (web, story 1998, rule 23). `top` is the outline button and is
 * always the search; `main` is the filled one, last. Only its words change. While the phone reads again the old line goes.
 * N-37 (web CR-0032, CR-0033a, daf7a671): while the phone finds its place, or the kitchens are read again, the main button
 * keeps its words and fill with the busy bar, and Search rests at 50%.
 */
export const areaAsk = (o: { error?: string | null; why: LocWhy | null; locating: boolean; busy?: boolean }): { line: string | null; alert: boolean; top: AreaBtn; main: AreaBtn } => {
  const waits = o.error ? !!o.busy : o.locating;
  const top: AreaBtn = { label: "Search for my address", act: "search", busy: false, resting: waits };
  if (o.error) return { line: o.error, alert: true, top, main: { label: "Try again", act: "retry", busy: waits, resting: false } };
  const line = o.why && !o.locating ? locLine(o.why, "search for your address") : null;
  return { line, alert: false, top, main: { label: o.why ? "Try again" : "Use my current location", act: "locate", busy: waits, resting: false } };
};

/**
 * Where web puts the rider's lane, by the phone's height (ui.css 1056, 1072 to 1077): 338 from the slip's top, 328 on a
 * phone 820 high or less, 298 at 700 or less. On the ask it is never lower than 202 above the slip's foot (the two
 * buttons, story 1998), and on a phone 700 high or less the ask has no rider. `slipHeight` is the paper's, edge to edge.
 */
export const areaLane = (height: number, slipHeight: number, onAsk: boolean) => {
  const h = height > 0 ? height : 915;
  if (!onAsk) return { shown: true, top: (h <= 700 ? 298 : h <= 820 ? 328 : 338) + WEB_TOP };
  if (h <= 700) return { shown: false, top: 0 };
  const webInside = slipHeight - 8 - 1;   // web's slip box starts 8 under the paper's top edge; its bottom line is not part of web's "100%"
  return { shown: true, top: Math.min(h <= 820 ? 328 : 338, webInside - 202) + WEB_TOP };
};

/**
 * N-38 (web CR-0034, daf7a671): finding the kitchen that does not answer in 4 s says so, with a line and Try again; the read
 * keeps running. Under 700 tall the rider is left out while it says so, so the line and the road never meet.
 */
/** Web: under the note on a short phone the pin goes. N-39 (CR-0035, daf7a671): 800 tall or less (was 730). */
export const areaPinShown = (line: boolean, finding: boolean, height: number) => !(line && !finding && (height > 0 ? height : 915) <= 800);

export const STALL_MS = 4000;
export const areaFinding = (stalled: boolean, height: number) => ({
  why: `Your address is saved.\n${stalled ? "This is taking longer than usual." : "The menu opens in a moment."}`,
  note: stalled ? "Check your network, then try again." : null,
  laneShown: !(stalled && (height > 0 ? height : 915) <= 700),
});

/** The screen's styles as plain numbers, so a test can hold them against web's values. */
export const areaLayout = ({ color }: InkTokens) =>
  ({
    // .ui-slip-why: 39, 238.47, 334 x 37.78 (two lines); Anek Latin 400 at 14 / 18.9
    why: { marginTop: 6, ...inkType("body", 400, 14, 18.9), textAlign: "center", color: color.textMuted },
    hero: { position: "absolute", left: 0, right: 0, alignItems: "center" },
    lane: { position: "absolute", left: 18, right: 18 },
    foot: { marginTop: "auto" },
    // .ui-loc-note (board LF1): an icon and the true line; the line keeps three lines so the box is the same for every cause
    note: { flexDirection: "row", gap: 10, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 8, backgroundColor: color.mdSurface },
    noteText: { flex: 1, minHeight: 58.8, ...inkType("body", 400, 14, 19.6), textAlign: "left", color: color.mdOnSurface },
    gap: { height: 12 },
    // web .ui-slip-later (CR-0034's line): Anek Latin 400 at 13 / 18.2; the button starts 8 below it
    later: { marginBottom: 8, ...inkType("body", 400, 13, 18.2), textAlign: "center", color: color.textMuted },
  }) as const;

// Web's three line icons, stroke 1.8, round ends.
const Icon: React.FC<{ size: number; color: string; children: React.ReactNode }> = ({ size, color, children }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{children}</Svg>
);
const PinMark = <><Path d="M12 22s7-7.2 7-12a7 7 0 1 0-14 0c0 4.8 7 12 7 12z" /><Circle cx={12} cy={10} r={2.5} /></>;
const OffMark = <><Path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><Circle cx={12} cy={10} r={3} /><Path d="M3 3l18 18" /></>;
const WarnMark = <><Circle cx={12} cy={12} r={9} /><Path d="M12 7v6M12 16.5v.5" /></>;

export const AreaScreen: React.FC<AreaScreenProps> = ({ error = null, busy = false, onRetry, onMap, onSearch, finding, locate = currentPlace, testID = "location-map-screen" }) => {
  const { width, height } = usePageSize();   // the page between the phone's bars, as web's rules mean it
  const { tokens } = useInk();
  const s = areaLayout(tokens);
  const [locating, setLocating] = useState(false);
  const [why, setWhy] = useState<LocWhy | null>(null);   // why the phone did not give its place
  const ask = areaAsk({ error, why, locating, busy });
  const badge = landingBadge(height);
  const lane = areaLane(height, landingSlipHeight(width, height, true), !finding);
  const rides = !finding && !ask.line && lane.shown;   // the rider rides in on the ask; a line takes his place
  // Web (story 1524): the two buttons show when the rider has stopped; their space is kept until then.
  const { landed, opacity, land } = useInkArrive();
  useEffect(() => { if (!rides && !finding) land(); }, [rides, finding, land]);   // no rider to wait for

  // N-38 (CR-0034): the 4 s clock runs while the kitchen is being found; Try again starts it again.
  const [stalled, setStalled] = useState(false);
  const [tries, setTries] = useState(0);
  const waitsForKitchen = !!finding && finding.leaving === false;
  useEffect(() => {
    if (!waitsForKitchen) { setStalled(false); return; }
    const t = setTimeout(() => setStalled(true), STALL_MS);
    return () => clearTimeout(t);
  }, [waitsForKitchen, tries]);
  const found = areaFinding(stalled, height);

  useEffect(() => {
    apiClient.getMenu().catch(() => {});   // the menu is read early so it is there when the rider has left
  }, []);

  async function useLocation() {
    setLocating(true);
    try {
      onMap(await locate());   // the map opens at the phone; the words come from the pin there
    } catch (e) {
      setWhy(locWhy(e, why));   // the true line; the filled button then says Try again
    } finally {
      setLocating(false);
    }
  }
  const act = { search: onSearch, locate: () => void useLocation(), retry: () => onRetry?.() };
  const heroShown = areaPinShown(!!ask.line, !!finding, height);

  return (
    <InkLanding title={finding ? "Finding your kitchen" : "Where does the food go?"} label="Your address" hero testID={testID}>
      <Text style={s.why}>{finding ? found.why : "We use it only to find your address\nand the kitchen near you."}</Text>

      {heroShown && (
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.hero as ViewStyle, { top: badge.top }]}>
          <InkBadge testID="area-pin" size={badge.size}>{(mark) => <Icon size={badge.icon} color={mark.color}>{PinMark}</Icon>}</InkBadge>
        </View>
      )}
      {finding ? (found.laneShown &&
        <InkRiderLane how={finding.leaving === false ? "wait" : "out"} onLeft={finding.onLeft} style={{ ...(s.lane as ViewStyle), top: lane.top }} />
      ) : rides ? (
        <InkRiderLane how="in" onStopped={land} style={{ ...(s.lane as ViewStyle), top: lane.top }} />
      ) : null}

      {finding && found.note && (
        <View style={s.foot}>
          <Text testID="area-stalled" accessibilityRole="text" accessibilityLiveRegion="polite" style={s.later}>{found.note}</Text>
          <InkButton testID="area-stalled-retry" label="Try again" onPress={() => { setStalled(false); setTries((n) => n + 1); finding.onRetry?.(); }} />
        </View>
      )}
      {!finding && (
        <View style={s.foot}>
          {ask.line && (
            <View testID="area-note" accessibilityRole={ask.alert ? "alert" : undefined} accessibilityLiveRegion="polite" style={s.note}>
              <Icon size={20} color={tokens.color.mdPrimary}>{ask.alert ? WarnMark : OffMark}</Icon>
              <Text style={s.noteText}>{ask.line}</Text>
            </View>
          )}
          <Animated.View style={{ opacity }}>
            <InkButton testID="area-top-button" variant="ghost" label={ask.top.label} resting={ask.top.resting} waiting={!landed} onPress={act[ask.top.act]} />
            <View style={s.gap} />
            <InkButton testID="area-main-button" label={ask.main.label} busy={ask.main.busy} busyLabel={ask.main.act === "retry" ? "Reading the kitchen again" : "Finding you"} waiting={!landed} onPress={act[ask.main.act]} />
          </Animated.View>
        </View>
      )}
    </InkLanding>
  );
};
