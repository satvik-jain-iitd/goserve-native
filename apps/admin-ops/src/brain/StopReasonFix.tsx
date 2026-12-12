// A2-S21: the owner fixes the reason of a stopped order (QA's pick, 12 Dec: rows like the admin lists). It shows the stop's
// own words, then the pick list of whoever stopped it (stopReasonsFor, Other last; InkPayRow, one pick, as A2-S18).
// A tap calls onSave once; the caller re-reads the line, and its code shows picked.
// The system has no pick list, so a system stop shows only its words. The save is a prop: nothing saves live by default.
import React from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { InkPayRow, useInk } from "@goserve/ui-components";
import { stopReasonsFor, type StopCode, type StopLine } from "@goserve/brain";
import { adminLayout } from "../screens/adminLayout";

type Save = (code: StopCode) => Promise<void>;

/** The rows to pick from; on marks the reason the line holds now. A failed save is quiet: the order has already stopped. */
export function stopFixRows(line: StopLine, onSave?: Save) {
  return (line.by && onSave ? stopReasonsFor(line.by) : []).map((r) => ({
    ...r,
    on: line.code === r.code,
    onPick: () => onSave!(r.code).catch(() => {}),
  }));
}

/** No onSave (W13: the live save is off): only the stop's words, no rows to tap. */
export function StopReasonFix({ line, onSave }: { line: StopLine; onSave?: Save }) {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const rows = stopFixRows(line, onSave);
  return (
    <View style={[a.group as ViewStyle, a.pad as ViewStyle]} accessibilityLabel="Why it stopped" testID="stop-fix">
      <Text style={a.h2 as TextStyle} accessibilityRole="header">Why it stopped</Text>
      <View style={a.row as ViewStyle}>
        <Text style={a.rowText as TextStyle}>{line.words ?? "No words given"}</Text>
      </View>
      {rows.length > 0 && (
        <View accessibilityRole="radiogroup" accessibilityLabel="Set the reason" style={{ gap: 8, paddingTop: 12 }}>
          {rows.map((r) => <InkPayRow key={r.code} label={r.label} on={r.on} onPick={() => void r.onPick()} testID={`stop-fix-${r.code}`} />)}
        </View>
      )}
    </View>
  );
}
