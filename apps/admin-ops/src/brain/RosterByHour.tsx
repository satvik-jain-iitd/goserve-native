// A4-S17: the roster by hour, a group at the end of the Numbers page (QA's frame pick, 12 Dec 2026).
// The look is the Per kitchen group of AdminNumbers.tsx (adminLayout); loading and error lines copy it.
// Rows show an hour and counts only: no rider is named.
import React, { useEffect, useState } from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import { apiClient, liveBrain } from "@goserve/api-client";
import { istDayOf } from "@goserve/brain";
import { adminLayout } from "../screens/adminLayout";

export type RosterDayView = liveBrain.RosterDayView;

const round1 = (x: number) => Math.round(x * 10) / 10;

/** One row per roster hour. online null: the on and off lines were not read. */
export function rosterListRows(view: RosterDayView): { slot: string; need: number; online: number | null; words: string }[] {
  return view.roster.map(({ seen, decision: { chose } }) => {
    const l = view.ledger?.rows.find((r) => r.slot === seen.slot);
    const words = [chose.basis === "forecast" ? null : chose.basis, view.verdicts?.[seen.slot] ?? null].filter(Boolean).join(" · ");
    return { slot: `${seen.slot.slice(11, 13)}:00`, need: chose.riders, online: view.ledger && l ? round1(l.onlineMin / 60) : view.ledger ? 0 : null, words };
  });
}

export const RosterByHour: React.FC<{ view?: RosterDayView | null; testID?: string }> = ({ view: given, testID = "roster-by-hour" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const [read, setRead] = useState<RosterDayView | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (given !== undefined || !apiClient.live) return;
    const now = new Date().toISOString();   // the clock is read once here, never in brain
    liveBrain.readRosterDay(istDayOf(now), now).then((v) => (v ? setRead(v) : setFailed(true)), () => setFailed(true));
  }, [given]);
  const v = given !== undefined ? given : read;
  if (failed && given === undefined) return <Text style={a.errorNote as TextStyle} accessibilityRole="alert">Could not load the roster. Try again.</Text>;
  return (
    <View style={a.group as ViewStyle} accessibilityLabel="Riders by hour" testID={testID}>
      <Text style={a.h2 as TextStyle} accessibilityRole="header">Riders by hour</Text>
      {!v ? <Text style={a.metaText as TextStyle}>Loading the roster</Text> : (
        <>
          <Text style={a.rowBold as TextStyle}>{v.dayNumber === null ? "Trips per rider hour cannot be counted yet" : `${v.dayNumber} trips per rider hour`}</Text>
          {!v.ledger && <Text style={a.metaText as TextStyle}>Online hours are not kept yet</Text>}
          {v.roster.length === 0 && <Text style={a.metaText as TextStyle}>No kitchen is open this day</Text>}
          {rosterListRows(v).map((r) => (
            <View key={r.slot} style={a.row as ViewStyle}>
              <View style={a.label as ViewStyle}>
                <Text style={a.rowLabel as TextStyle}>{r.slot}</Text>
                <Text style={a.rowSubMono as TextStyle}>{r.online === null ? `Need ${r.need}` : `Need ${r.need} · online ${r.online}`}</Text>
              </View>
              {r.words !== "" && <Text style={a.rowText as TextStyle}>{r.words}</Text>}
            </View>
          ))}
        </>
      )}
    </View>
  );
};
