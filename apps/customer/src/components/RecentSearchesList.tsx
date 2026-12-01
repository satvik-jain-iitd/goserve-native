// "Recently searched" of "Serving at": port of web origin/main:app/src/screens/DeliverToScreen.tsx (ac13c7ab).
// The saved card and rows; a clock, no three-dot menu. Web has no "Clear" here, so native has none. Owner rule: no distance under the clock.
import React from "react";
import { Palette } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import type { Recent } from "../lib/addresses";
import { AddressCard } from "./SavedAddressesList";

export interface RecentSearchesListProps {
  rows: Recent[];
  selectedId: string | null;
  onSelect: (r: Recent) => void;
  onViewAll?: () => void;
}

export function RecentSearchesList({ rows, selectedId, onSelect, onViewAll }: RecentSearchesListProps) {
  if (rows.length === 0) return null;
  return (
    <AddressCard
      testID="recent-searches-list"
      head="Recently searched"
      onViewAll={onViewAll}
      viewAllLabel="View all recent searches"
      rows={rows.map((r) => ({
        id: r.id, icon: <GoIcon.History size={20} color={Palette.forestGreen} />, title: r.name, sub: r.address,
        selected: r.id === selectedId, label: `Serve at ${r.name}`, onPress: () => onSelect(r),
      }))}
    />
  );
}
