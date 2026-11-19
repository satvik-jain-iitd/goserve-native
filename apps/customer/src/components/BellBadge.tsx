import React from "react";
import { View, StyleSheet, Platform, StyleProp, ViewStyle } from "react-native";
import { Palette, Radius } from "@goserve/design-system";

export interface BellBadgeProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Story S1.2a (XS): BellBadge Component (Board N0 / Alert screen hero)
 * Reference: origin/main:app/src/screens/AlertsAsk.tsx & .ui-bellbadge in ui.css
 * - Square badge: width 96 (or custom size), height 96, borderRadius: Radius.sm (6px)
 * - Background: Palette.accentLimeSoft / Palette.lime (or #D4E5A3)
 * - Centered Bell SVG icon: stroke Palette.forestGreen (#45654E), size 48x48
 */
export const BellBadge: React.FC<BellBadgeProps> = ({
  size = 96,
  style,
}) => {
  const iconSize = Math.round((size * 48) / 96);
  const strokeColor = Palette.forestGreen;

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: Radius.sm, // Owner mandate: square with small 6px radius
          backgroundColor: Palette.accentLimeSoft || "#D4E5A3",
        },
        style,
      ]}
      testID="bell-badge"
    >
      {Platform.OS === "web" ? (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
        </svg>
      ) : (
        // Native fallback representation preserving visual geometry
        <View style={[styles.bellFallback, { width: iconSize, height: iconSize }]}>
          <View style={[styles.bellDome, { borderColor: strokeColor }]} />
          <View style={[styles.bellRim, { backgroundColor: strokeColor }]} />
          <View style={[styles.bellClapper, { backgroundColor: strokeColor }]} />
        </View>
      )}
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
  bellFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  bellDome: {
    width: "60%",
    height: "65%",
    borderWidth: 2.2,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  bellRim: {
    width: "82%",
    height: 2.5,
    borderRadius: 2,
    marginTop: -1,
  },
  bellClapper: {
    width: 6,
    height: 4,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    marginTop: 1,
  },
});
