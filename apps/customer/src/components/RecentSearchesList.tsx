// "Recently searched" of "Serving at": port of web origin/main:app/src/screens/DeliverToScreen.tsx (ac13c7ab).
// The saved card and rows; a clock, no three-dot menu. Web has no "Clear" here, so native has none. Owner rule: no distance under the clock.
import React from "react";
import { Pressable, Text, View } from "react-native";
import { InkTag, inkType, useInk } from "@goserve/ui-components";
import type { Recent } from "../lib/addresses";
import { AddressCard, Matched, RowIcon, cardLayout } from "./SavedAddressesList";

export interface RecentSearchesListProps {
  rows: Recent[];
  selectedId: string | null;
  onSelect: (r: Recent) => void;
  onViewAll?: () => void;
  head?: string;
  place?: boolean;   // rows are found places (a pin), not past searches (a clock)
  testID?: string;
}

export function RecentSearchesList({ rows, selectedId, onSelect, onViewAll, head = "Recently searched", place = false, query, testID = "recent-searches-list" }: RecentSearchesListProps & { query?: string }) {
  if (rows.length === 0) return null;
  return (
    <AddressCard
      query={query}
      testID={testID}
      head={head}
      onViewAll={onViewAll}
      viewAllLabel="View all recent searches"
      rows={rows.map((r) => ({
        id: r.id, icon: <RowIcon kind={place ? "pin" : "clock"} />, title: r.name, sub: r.address,
        selected: r.id === selectedId, label: `Serve at ${r.name}`, onPress: () => onSelect(r),
      }))}
    />
  );
}

/** Web's found places (DeliverToScreen "Places", ui.css 725 to 730): a head, then rows with no tile and no menu, 14 above
 *  and under, a 1 px line under each; the name (the typed match bold) with "We deliver here" or "Not yet", then the address. */
export function PlaceHits({ rows, query, onSelect, testID = "place-hits-list" }: { rows: Recent[]; query: string; onSelect: (r: Recent) => void; testID?: string }) {
  const { tokens } = useInk();
  const s = cardLayout(tokens);
  return (
    <View testID={testID} accessibilityLabel="Places">
      <Text style={s.head} accessibilityRole="header">{`Places · ${rows.length} found`}</Text>
      {rows.map((r, i) => (
        <Pressable key={`${i}-${r.id}`} onPress={() => onSelect(r)} accessibilityRole="button" accessibilityLabel={r.name} testID={`place-${i}`}
          style={{ paddingVertical: 14, gap: 2, borderBottomWidth: 1, borderBottomColor: tokens.color.mdOutlineVariant }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <Text style={s.title}><Matched text={r.name} query={query} bold={inkType("body", 600, 17, 20.4)} /></Text>
            {/* Live builds: liveMap.placeSearch says whether a kitchen delivers there (App search). Mock only: the OpenStreetMap search does not, so no word. */}
            {r.served === undefined ? null : <InkTag label={r.served ? "We deliver here" : "Not yet"} kind={r.served ? "ready" : "outline"} />}
          </View>
          <Text style={s.sub}>{r.address}</Text>
        </Pressable>
      ))}
    </View>
  );
}
