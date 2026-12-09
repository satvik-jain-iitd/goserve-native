// Port of origin/main:app/src/screens/WhereToDeliver.tsx (Story 1548), parity pass 1 (state menu-far at 62d2cf4).
// A box that must be answered: no close button, no tap outside, Back does nothing.
// Outline button above, filled one last. The line under it keeps its space so the box height never changes.
import React from "react";
import { Text } from "react-native";
import { InkSheet, InkSheetButton, InkSheetTitle, sheetLayout, useInk } from "@goserve/ui-components";

export interface WhereToDeliverProps {
  served: boolean;
  onOther: () => void;
  onCurrent: () => void;
}

export default function WhereToDeliver({ served, onOther, onCurrent }: WhereToDeliverProps) {
  const { tokens } = useInk();
  return (
    <InkSheet label="Where should we deliver?" testID="where-to-deliver">
      <InkSheetTitle>Where should we deliver?</InkSheetTitle>
      <InkSheetButton variant="ghost" icon="list" label="Use another address" onPress={onOther} testID="where-other" />
      <InkSheetButton icon="locate" label="Use current location" disabled={!served} onPress={onCurrent} testID="where-current" />
      <Text style={sheetLayout(tokens).note} accessibilityLiveRegion="polite">{served ? "" : "We do not deliver here yet"}</Text>
    </InkSheet>
  );
}
