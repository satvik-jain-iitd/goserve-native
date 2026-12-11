// 9-S24: Where to open next, the add-a-place form. QA's pick (owner delegated, 12 Dec): the fields of the City page's
// Add a kitchen form (InkField, InkInput plain, lat and lng side by side), one Save button. The limits are the ones
// of candidate_places (9-S15, docs/ai-plan/sql/9/002), checked before any call.
import React, { useState } from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { InkButton, InkField, InkInput, useInk } from "@goserve/ui-components";
import { liveBrain } from "@goserve/api-client";
import { adminLayout } from "../screens/adminLayout";

type Place = { name: string; lat: number; lng: number; rentRupees: number };
type Fields = { name: string; lat: string; lng: string; rent: string };
const EMPTY: Fields = { name: "", lat: "", lng: "", rent: "" };

const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The words to show, or null when onAdd said yes. onAdd is called only for a place inside every limit. */
export async function addPlace(f: Fields, onAdd: (x: Place) => Promise<true | null>): Promise<string | null> {
  const name = f.name.trim(), lat = num(f.lat), lng = num(f.lng), rentRupees = num(f.rent);
  if (name.length === 0) return "Type a name";
  if (name.length > 60) return "A name is 60 letters at most";
  if (!within(lat, -90, 90)) return "Lat is a number from -90 to 90";
  if (!within(lng, -180, 180)) return "Lng is a number from -180 to 180";
  if (!within(rentRupees, 0, Number.MAX_SAFE_INTEGER / 100)) return "Rent is a number, 0 or more";
  return (await onAdd({ name, lat, lng, rentRupees })) ? null : "Could not save. Try again.";
}

export const NextKitchenAdd: React.FC<{
  onAdd?: (x: Place) => Promise<true | null>;
  onSaved?: () => void;
  /** Tests and previews: the fields and words it opens with. */
  start?: { fields?: Fields; said?: string };
  testID?: string;
}> = ({ onAdd = liveBrain.addCandidatePlace, onSaved, start, testID = "next-kitchen-add" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const [f, setF] = useState<Fields>(start?.fields ?? EMPTY);
  const [said, setSaid] = useState<string | null>(start?.said ?? null);
  const save = async () => {
    const r = await addPlace(f, onAdd);
    setSaid(r);
    if (r === null) { setF(EMPTY); onSaved?.(); }
  };
  const field = (label: string, k: keyof Fields, mono = false) => (
    <InkField label={label}>
      <InkInput plain mono={mono} value={f[k]} onChangeText={(v) => { setF({ ...f, [k]: v }); setSaid(null); }} accessibilityLabel={label}
        keyboardType={mono ? "numbers-and-punctuation" : "default"} testID={`place-${k}`} />
    </InkField>
  );
  return (
    <View style={[a.group as ViewStyle, { gap: 16 }]} accessibilityLabel="Add a place" testID={testID}>
      <Text style={[a.h2 as TextStyle, { marginBottom: 0 }]} accessibilityRole="header">Add a place</Text>
      {field("Name", "name")}
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1, minWidth: 0 }}>{field("Lat", "lat", true)}</View>
        <View style={{ flex: 1, minWidth: 0 }}>{field("Lng", "lng", true)}</View>
      </View>
      {field("Rent a month", "rent", true)}
      {said ? <Text style={[a.errorNote as TextStyle, { paddingHorizontal: 0 }]} accessibilityRole="alert">{said}</Text> : null}
      <InkButton label="Save place" onPress={() => void save()} testID="place-save" />
    </View>
  );
};
