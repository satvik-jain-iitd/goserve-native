// 9-S19: Where to open next, the ranked list. QA's pick (owner delegated, 12 Dec): rows like the admin lists (adminLayout),
// the places best first, then the pins. A pin under the privacy floor shows "fewer than 3" and no counts. Places are shop
// sites and pins are area codes: nothing personal.
import React, { useEffect, useState } from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import { liveBrain } from "@goserve/api-client";
import { NEXT_KITCHEN_PARAMS, nextKitchenPick, type NextKitchenPickIn } from "@goserve/brain";
import { rs } from "@goserve/shared-utils";
import { adminLayout } from "../screens/adminLayout";

type Picked = ReturnType<typeof nextKitchenPick>;

/** The same rounding as nextKitchenMorning (9-S11). */
export function nextKitchenBandWords(b: { lo: number; hi: number }): string {
  const lo = Math.round(b.lo), hi = Math.round(b.hi);
  return hi === 0 ? "less than 1 order a day" : `about ${lo} to ${hi} orders a day`;
}

const perPoint = (paise: number | null) => (paise === null ? "no score yet" : `${rs(Math.round(paise / 100).toLocaleString("en-IN"))} a point`);

const liveLoad = () => liveBrain.loadNextKitchen(new Date().toISOString(), NEXT_KITCHEN_PARAMS);

export const NextKitchen: React.FC<{ picked?: Picked | null; load?: () => Promise<NextKitchenPickIn | null>; testID?: string }> = ({ picked: given, load = liveLoad, testID = "next-kitchen" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const [read, setRead] = useState<Picked | null | undefined>(undefined);
  useEffect(() => {
    if (given !== undefined) return;
    load().then((x) => setRead(x ? nextKitchenPick(x, NEXT_KITCHEN_PARAMS) : null), () => setRead(null));
  }, [given, load]);

  const picked = given !== undefined ? given : read;
  const say = (words: string) => <Text style={a.metaText as TextStyle}>{words}</Text>;
  return (
    <View style={a.group as ViewStyle} accessibilityLabel="Where to open next" testID={testID}>
      <Text style={a.h2 as TextStyle} accessibilityRole="header">Where to open next</Text>
      {picked === undefined ? say("Loading the places") : picked === null ? say("Not ready yet") : picked.ranked.length === 0 ? say("No places yet. Add one below.") : null}
      {picked?.ranked.map((r) => (
        <View key={r.placeId} style={a.row as ViewStyle}>
          <View style={a.label as ViewStyle}>
            <Text style={a.rowLabel as TextStyle}>{r.name}</Text>
            <Text style={a.rowSub as TextStyle}>{`Score ${r.score} · ${perPoint(r.rentPerPointPaise)} · ${nextKitchenBandWords(r.band.chose)}`}</Text>
          </View>
        </View>
      ))}
      {picked && picked.pins.length > 0 && <Text style={[a.h2 as TextStyle, { marginTop: 16 }]} accessibilityRole="header">Pins</Text>}
      {picked?.pins.map((p) => (
        <View key={p.pin} style={a.row as ViewStyle}>
          <Text style={a.mono as TextStyle}>{p.pin}</Text>
          <Text style={a.rowText as TextStyle}>{"hidden" in p ? p.hidden : `${p.lookers} looked, ${p.askers} asked`}</Text>
        </View>
      ))}
    </View>
  );
};
