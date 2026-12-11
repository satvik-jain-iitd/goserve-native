// F5-S13: the morning brief as one block for the top of the Numbers page (QA's frame pick, 12 Dec 2026: a block, not a tab).
// The look is the Per kitchen group of AdminNumbers.tsx (adminLayout). Words come only from the Brief. A bad line is drawn
// in the error ink (alarmFact) as its mark; a watch line in full ink, bold; ok and none lines in plain row text.
import React, { useEffect, useState } from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import { apiClient, liveBrain } from "@goserve/api-client";
import { BRIEF_PARAMS, briefDayOf, briefOfInputs, type Brief, type BriefMark } from "@goserve/brain";
import { adminLayout, type AdminLayout } from "../screens/adminLayout";

const lineStyle = (a: AdminLayout, mark: BriefMark) => (mark === "bad" ? a.alarmFact : mark === "watch" ? a.rowLabel : a.rowText);

export interface BriefPageProps {
  /** null: the read is still running. Not given: a live build reads yesterday's brief itself. */
  brief?: Brief | null;
  testID?: string;
}

export const BriefPage: React.FC<BriefPageProps> = ({ brief: given, testID = "brief-page" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const [read, setRead] = useState<Brief | null>(null);
  useEffect(() => {
    if (given !== undefined || !apiClient.live) return;
    // The clock is read once here, never in brain.
    liveBrain.readBriefDay(briefDayOf(new Date().toISOString())).then((x) => setRead(briefOfInputs(x, BRIEF_PARAMS)), () => {});
  }, [given]);
  const b = given !== undefined ? given : read;
  return (
    <View style={a.group as ViewStyle} accessibilityLabel="Yesterday" testID={testID}>
      <Text style={a.h2 as TextStyle} accessibilityRole="header">{b ? `Yesterday · ${b.title}` : "Yesterday"}</Text>
      {!b ? <Text style={a.metaText as TextStyle}>Reading yesterday...</Text> : (
        <>
          <Text style={a.rowBold as TextStyle} testID="brief-top">{b.top}</Text>
          {b.parts.map((p) => (
            <View key={p.name} style={a.group as ViewStyle} accessibilityLabel={p.title}>
              <Text style={a.h2 as TextStyle} accessibilityRole="header">{p.title}</Text>
              {p.lines.length === 0 ? <Text style={a.metaText as TextStyle}>Nothing here</Text> : p.lines.map((l, i) => (
                <View key={i} style={a.row as ViewStyle} testID={`brief-line-${l.mark}`}>
                  <View style={a.label as ViewStyle}><Text style={lineStyle(a, l.mark) as TextStyle}>{l.text}</Text></View>
                </View>
              ))}
            </View>
          ))}
        </>
      )}
    </View>
  );
};
