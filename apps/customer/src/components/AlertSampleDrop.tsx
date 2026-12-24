// The sample alert card on the alerts ask (S05-02): web's .ui-ask-alert at b91fcdf, as drawn in v3-007-d and mm-007f-n.
// It only shows what an alert looks like, so it is not a control and the screen reader does not hear it.
import React from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { inkType, useInk, type InkTokens } from "@goserve/ui-components";

/** The card's numbers as plain values. A colour with no token is typed once, with its line in web's look.css. */
export function alertSampleLayout(tokens: InkTokens) {
  const night = tokens.theme === "night";
  const card: ViewStyle = {
    position: "absolute", left: 14, right: 14, top: 14, height: 72, paddingHorizontal: 14,
    flexDirection: "row", alignItems: "center", gap: 14, borderRadius: tokens.size.radiusCard, backgroundColor: tokens.color.raised,
    boxShadow: [{ offsetX: 0, offsetY: 6, blurRadius: 18, spreadDistance: 0, color: "rgba(0, 0, 0, 0.32)" }],   // look.css 75
    ...(night ? { borderWidth: 1, borderColor: "#3a4766" } : null),   // look.css 79
  };
  const tile: ViewStyle = { width: 44, height: 44, borderRadius: tokens.size.radiusS, alignItems: "center", justifyContent: "center", backgroundColor: tokens.color.action };
  const bell = { size: 24, color: tokens.color.onAction };
  const line1: TextStyle = { ...inkType("body", 700, 17, 22), color: tokens.color.inkGreen };
  const line2: TextStyle = { ...inkType("body", 400, 13, 16), color: night ? "#aeb8d0" : "#5b6b60" };   // look.css 81, 78
  return { card, tile, bell, line1, line2 };
}

export const AlertSampleDrop: React.FC = () => {
  const { tokens } = useInk();
  const l = alertSampleLayout(tokens);
  return (
    <View style={l.card} testID="alert-sample-drop" pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={l.tile}>
        {/* Web's bell (icons.tsx). Wave 2 brings it to InkIcon; use that one then. */}
        <Svg width={l.bell.size} height={l.bell.size} viewBox="0 0 24 24" fill="none" stroke={l.bell.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.600 1.800H4.400z" />
          <Path d="M10 21a2.200 2.200 0 0 0 4 0" />
          <Path d="M12 3v2" />
        </Svg>
      </View>
      <View>
        {/* A picture of a card with a fixed height: its words do not grow with the phone's letter size. */}
        <Text style={l.line1} allowFontScaling={false}>Your rider is at your door.</Text>
        <Text style={l.line2} allowFontScaling={false}>GoServe · now</Text>
      </View>
    </View>
  );
};

export default AlertSampleDrop;
