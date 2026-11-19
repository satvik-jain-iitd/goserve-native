import React, { useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Animated,
  Platform,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Palette } from "@goserve/design-system";

export interface CenterPinDropperProps {
  isDragging?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function CenterPinDropper({
  isDragging = false,
  style,
  testID = "center-pin-dropper",
}: CenterPinDropperProps) {
  const liftAnim = useRef(new Animated.Value(0)).current;
  const shadowAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(liftAnim, {
        toValue: isDragging ? -14 : 0,
        friction: 7,
        tension: 80,
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.spring(shadowAnim, {
        toValue: isDragging ? 0.6 : 1,
        friction: 7,
        tension: 80,
        useNativeDriver: Platform.OS !== "web",
      }),
    ]).start();
  }, [isDragging, liftAnim, shadowAnim]);

  return (
    <View
      style={[styles.container, style]}
      pointerEvents="none"
      testID={testID}
      aria-hidden={true}
    >
      {Platform.OS === "web" ? (
        <Animated.View
          style={{
            width: 60,
            height: 80,
            transform: [{ translateY: liftAnim }],
          }}
        >
          {/* Canonical SVG from origin/main:app/src/screens/PinMapScreen.tsx:275 */}
          <svg
            viewBox="177 354 60 80"
            width="60"
            height="80"
            style={{ display: "block" }}
          >
            {/* Halo circle */}
            <circle
              cx="207"
              cy="400"
              r="30"
              fill={Palette.forestGreen}
              opacity="0.14"
            />
            {/* Shadow ellipse */}
            <ellipse
              cx="207"
              cy="404"
              rx="7"
              ry="3"
              fill={Palette.ink}
              opacity={isDragging ? 0.15 : 0.3}
            />
            {/* Pin body */}
            <path
              d="M207 360 c-9 0 -15 7 -15 15 c0 11 15 29 15 29 s15 -18 15 -29 c0 -8 -6 -15 -15 -15z"
              fill={Palette.forestGreen}
            />
            {/* White center dot */}
            <circle cx="207" cy="375" r="5" fill="#ffffff" />
          </svg>
        </Animated.View>
      ) : (
        <View style={styles.nativeWrapper}>
          <Animated.View
            style={[
              styles.shadow,
              {
                transform: [{ scale: shadowAnim }],
                opacity: isDragging ? 0.15 : 0.3,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.halo,
              {
                transform: [{ translateY: liftAnim }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pinHead,
              {
                transform: [{ translateY: liftAnim }],
              },
            ]}
          >
            <View style={styles.pinDot} />
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 60,
    height: 80,
    transform: [{ translateX: -30 }, { translateY: -50 }], // transform: translate(-50%, -62.5%) for tip anchor
    alignItems: "center",
    justifyContent: "center",
    zIndex: 600,
  },
  nativeWrapper: {
    width: 60,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
  },
  shadow: {
    position: "absolute",
    bottom: 2,
    width: 14,
    height: 6,
    borderRadius: 7,
    backgroundColor: Palette.ink,
  },
  halo: {
    position: "absolute",
    bottom: -6,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Palette.forestGreen,
    opacity: 0.14,
  },
  pinHead: {
    position: "absolute",
    top: 6,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FFFFFF",
  },
});
