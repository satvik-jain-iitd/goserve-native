// A3-S13: the group "Pins that look wrong" on the Numbers screen. The look is the Per kitchen group of
// AdminNumbers.tsx (adminLayout), so no new frame pick. Rows show a short order number, metres and counts: nothing personal.
import React from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import { DOOR_PARAMS, doorPlaces, doorStop, gapShare, pinGap, wrongPins, type DoorParams, type DoorRow } from "@goserve/brain";
import { adminLayout } from "../screens/adminLayout";

export function wrongPinsView(rows: readonly DoorRow[], params: DoorParams = DOOR_PARAMS) {
  const g = gapShare(rows.map((r) => pinGap(r.pin, doorStop(r, params), params)));
  const items = wrongPins(doorPlaces(rows, params), params).map((f) => ({
    key: f.placeKey,
    first: `No. ${f.newestOrderId.slice(0, 8)}`,   // the displayId rule of packages/api-client/src/client.ts:46
    second: `${f.gapM} m from the pin · ${f.orders} orders${f.doorMin !== null ? ` · ${f.doorMin} min at the door` : ""}`,
  }));
  return { line: `${g.over} of ${g.withPin} orders ended more than ${params.wrongPinM} m from the pin`, items };
}

export const WrongPins: React.FC<{ rows: DoorRow[] | null; testID?: string }> = ({ rows, testID = "wrong-pins" }) => {
  const { tokens } = useInk();
  if (!rows) return null;
  const a = adminLayout(tokens);
  const v = wrongPinsView(rows);
  return (
    <View style={a.group as ViewStyle} accessibilityLabel="Pins that look wrong" testID={testID}>
      <Text style={a.h2 as TextStyle} accessibilityRole="header">Pins that look wrong</Text>
      {v.items.length === 0 ? <Text style={a.metaText as TextStyle}>No pin looks wrong</Text> : <Text style={a.metaText as TextStyle}>{v.line}</Text>}
      {v.items.map((i) => (
        <View key={i.key} style={a.row as ViewStyle}>
          <View style={a.label as ViewStyle}>
            <Text style={a.rowLabel as TextStyle}>{i.first}</Text>
            <Text style={a.rowSubMono as TextStyle}>{i.second}</Text>
          </View>
        </View>
      ))}
    </View>
  );
};
