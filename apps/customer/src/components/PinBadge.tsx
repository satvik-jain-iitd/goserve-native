import React from "react";
import { View, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { Palette, Radius } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface PinBadgeProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * PinBadge Component (Board A1 / Location screen hero)
 * Symmetrical counterpart to BellBadge on AlertsAskScreen:
 * - Square badge: width 96 (or custom size), height 96, borderRadius: Radius.sm (6px)
 * - Background: Palette.accentLimeSoft || "#D4E5A3" (soft light green/lime box)
 * - Centered GoIcon.Pin: stroke Palette.forestGreen (#45654E), size 48x48
 */
export const PinBadge: React.FC<PinBadgeProps> = ({
  size = 96,
  style,
  testID = "pin-badge",
}) => {
  const iconSize = Math.round((size * 48) / 96);

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: Radius.sm, // Owner mandate: square with 6px radius
          backgroundColor: Palette.accentLimeSoft || "#D4E5A3",
        },
        style,
      ]}
      testID={testID}
    >
      <GoIcon.Pin size={iconSize} strokeWidth={1.8} color={Palette.forestGreen} />
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginVertical: 8,
  },
});
