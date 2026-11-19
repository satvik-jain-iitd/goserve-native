import React from "react";
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from "react-native";
import { Palette } from "@goserve/design-system";
import Svg, { Polygon, Polyline } from "react-native-svg";

export interface TornTopProps {
  style?: StyleProp<ViewStyle>;
  testID?: string;
  fillColor?: string;
  strokeColor?: string;
}

// Canonical 25 whole teeth matching origin/main:app/src/ui/index.tsx:249
const TEETH = Array.from({ length: 25 }, (_, i) => `${i * 14},10 ${i * 14 + 7},0`).join(" ") + " 350,10";

/**
 * TornTop — Signature torn-top perforated paper edge.
 * 25 whole teeth in paper colour with slip hairline, stretched to full width.
 */
export const TornTop: React.FC<TornTopProps> = ({
  style,
  testID = "torn-top",
  fillColor = Palette.surface,
  strokeColor = "rgba(38, 53, 40, 0.18)",
}) => {
  return (
    <View style={[styles.container, style]} testID={testID} aria-hidden={true}>
      <Svg
        viewBox="0 0 350 10"
        preserveAspectRatio="none"
        style={styles.svg}
      >
        <Polygon points={`${TEETH} 350,10 0,10`} fill={fillColor} />
        <Polyline
          points={TEETH}
          fill="none"
          stroke={strokeColor}
          strokeWidth={1}
        />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 10,
    width: "100%",
    overflow: "visible",
  },
  svg: {
    width: "100%",
    height: 10,
    ...(Platform.OS === "web" ? ({ display: "block" } as any) : {}),
  },
});
