// 12-S13: the photo step in the pickup sheet. It holds no state and calls no camera; the parent (12-S24) passes
// everything in. QA's pick (owner delegated, 12 Dec): one row, Skip (outline) on the left, Take photo (filled) on the right: rule 29, the main button is filled and on the right.
// Mode off (the default, pack_photo@2) draws nothing (fence 9: an option, never friction).
import React from "react";
import { Image, Text, View, type ViewStyle } from "react-native";
import { GoQuantityStepper, InkButton, useInk } from "@goserve/ui-components";
import type { PackHandoverChose } from "@goserve/brain";
import { kitchenLayout } from "../screens/KitchenScreen";
import { orderSheetLayout } from "../screens/OrderSheet";

export interface PackPhotoStepProps {
  chose: PackHandoverChose;
  preview: string | null;
  bagCount: number;
  onTake: () => void;
  onSkip: () => void;
  onBags: (n: number) => void;
}

export function PackPhotoStep({ chose, preview, bagCount, onTake, onSkip, onBags }: PackPhotoStepProps) {
  const { tokens } = useInk();
  const s = kitchenLayout(tokens);
  const o = orderSheetLayout(tokens);
  if (!chose.showStep) return null;
  if (preview) return (
    <View style={s.group}>
      <Image source={{ uri: preview }} accessibilityLabel="Photo of the closed bag" style={{ width: "100%", height: 160, borderRadius: tokens.size.radiusS }} />
      <View style={s.row}>
        <Text style={s.rowText}>{bagCount} {bagCount === 1 ? "bag" : "bags"}</Text>
        <GoQuantityStepper quantity={bagCount} min={1} max={10} label="bags" onDecrement={() => onBags(bagCount - 1)} onIncrement={() => onBags(bagCount + 1)} />
      </View>
    </View>
  );
  if (chose.answer === "go") return null;
  const must = chose.answer === "need_photo";
  return (
    <View style={s.group}>
      {must ? <Text accessibilityRole="alert" style={s.rowLabel}>Take a photo of the closed bag first.</Text> : null}
      <Text style={s.rowSub}>Shoot the closed bag from the top. No face, no label.</Text>
      <View style={[o.pair as ViewStyle, { paddingTop: 12 }]}>
        {must ? null : <InkButton variant="ghost" label="Skip" onPress={onSkip} style={o.half} testID="pack-skip" />}
        <InkButton label="Take photo" onPress={onTake} style={o.half} testID="pack-take" />
      </View>
    </View>
  );
}
