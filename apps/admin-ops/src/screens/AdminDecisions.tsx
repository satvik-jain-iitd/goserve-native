// Port of web AdminDecisions (story #263, changed by story #1068; 62d2cf4). The database decides with the Rules; there is
// nothing to switch. Parity pass 1 (state admin-rider-rules): web's inner Settings screen hides the group's own title
// (app.css 108), then the line and one row with Chrome's 13 px radio, checked and asleep.
import React from "react";
import { ScrollView, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { ScrollCue, useInk } from "@goserve/ui-components";
import { adminLayout } from "./adminLayout";
import { SeatRows } from "../brain/SeatRows";
import type { SeatWordsRow } from "../brain/seatWords";
import { SeatSheet, type SeatSheetProps } from "../brain/SeatOnOffSheet";

export interface AdminDecisionsProps {
  testID?: string;
  /** F4-S21: who decides each choice here (seatRowsOf), under the Rules row. Left out or null: the screen is as today. */
  seats?: SeatWordsRow[] | null;
  /** F4-S22: the turn-on and turn-off sheet for one seat, open while given. Left out: no sheet. */
  seatSheet?: SeatSheetProps;
  /** W17B: a tap on a seat row (live builds). Left out: the rows are plain, as before. */
  onSeat?: (kind: import("@goserve/brain").DecisionKind) => void;
}

export const AdminDecisions: React.FC<AdminDecisionsProps> = ({ testID = "admin-decisions", seats, seatSheet, onSeat }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const c = tokens.color;
  return (
    <ScrollCue testID="rules-cue">{(cue) => (
    <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={a.pad as ViewStyle}>
      <View style={a.group as ViewStyle} testID={testID} accessibilityLabel="Decisions">
        <Text style={a.metaText as TextStyle}>Who picks the rider for each ready order.</Text>
        <View style={a.row as ViewStyle} accessibilityRole="radio" accessibilityState={{ checked: true, disabled: true }} accessibilityLabel="Rules" testID="engine-rules">
          <View style={a.label as ViewStyle}>
            <Text style={a.rowLabel as TextStyle}>Rules</Text>
            <Text style={a.rowSub as TextStyle}>Free rider with the fewest trips, then the shortest way. No outside call. Cost zero.</Text>
          </View>
          {/* Chrome's radio, 13 px with 5 before and 3 after, checked and asleep: a pale ring and a pale dot */}
          <View style={{ width: 13, height: 13, marginLeft: 5, marginRight: 3, borderRadius: 6.5, borderWidth: 1, borderColor: c.mdOutlineVariant, alignItems: "center", justifyContent: "center", opacity: 0.6 }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: c.textMuted }} />
          </View>
        </View>
      </View>
      {seats ? <SeatRows rows={seats} onPick={onSeat} /> : null}
      {seatSheet ? <SeatSheet {...seatSheet} /> : null}
    </ScrollView>
    )}</ScrollCue>
  );
};

export default AdminDecisions;
