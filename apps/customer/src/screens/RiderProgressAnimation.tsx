import React, { useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Platform,
  Animated,
  Easing,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Palette, Radius } from "@goserve/design-system";

export interface RiderProgressAnimationProps {
  how?: "in" | "wait" | "out";
  onReachedCenter?: () => void;
  onReachedRight?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * RiderProgressAnimation: 1:1 Canonical GoServe Rider Lane
 * Reference: origin/main:app/src/screens/AreaScreen.tsx:lane() & app/src/ui/ui.css:1029-1049
 * - stories 1381 and 1384 (boards A1d, A1e): the rider lane under the pin
 * - "in": rides in once in 1.2s cubic-bezier(.2, .7, .3, 1) from -220px to center
 * - "wait": stands in center while user decides
 * - "out": rides out to the right (+240px) in 800ms cubic-bezier(.6, 0, .9, .5)
 * - Animated spoke wheels spinning (500ms), road moving (450ms), and 3-path wind gusts
 */
export const RiderProgressAnimation: React.FC<RiderProgressAnimationProps> = ({
  how = "in",
  onReachedCenter,
  onReachedRight,
  style,
  testID = "rider-progress-animation",
}) => {
  const rideX = useRef(new Animated.Value(how === "in" ? -220 : 0)).current;
  const wheelSpin = useRef(new Animated.Value(0)).current;
  const roadOffset = useRef(new Animated.Value(0)).current;
  const windGust = useRef(new Animated.Value(0)).current;

  // Continuous wheel spin & road track loop
  useEffect(() => {
    // 500ms wheel spin loop
    const spinLoop = Animated.loop(
      Animated.timing(wheelSpin, {
        toValue: 1,
        duration: 500,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinLoop.start();

    // 450ms road movement loop
    const roadLoop = Animated.loop(
      Animated.timing(roadOffset, {
        toValue: 1,
        duration: 450,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    roadLoop.start();

    // 900ms wind gust loop
    const windLoop = Animated.loop(
      Animated.timing(windGust, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    windLoop.start();

    return () => {
      spinLoop.stop();
      roadLoop.stop();
      windLoop.stop();
    };
  }, []);

  // Handle phase changes: "in" -> "wait" -> "out"
  useEffect(() => {
    if (how === "in") {
      rideX.setValue(-220);
      Animated.timing(rideX, {
        toValue: 0,
        duration: 1200,
        easing: Easing.bezier(0.2, 0.7, 0.3, 1.0),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          onReachedCenter?.();
        }
      });
    } else if (how === "out") {
      rideX.setValue(0);
      Animated.timing(rideX, {
        toValue: 240,
        duration: 800,
        easing: Easing.bezier(0.6, 0, 0.9, 0.5),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          onReachedRight?.();
        }
      });
    } else {
      rideX.setValue(0);
    }
  }, [how]);

  const spinInterpolate = wheelSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const roadTranslateX = roadOffset.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -18],
  });

  return (
    <View style={[styles.laneContainer, style]} testID={testID} aria-hidden={true}>
      {/* Animated Dashed Road Track (.ui-lane-road) */}
      <View style={styles.roadTrackWrapper}>
        <Animated.View
          style={[
            styles.roadDashes,
            { transform: [{ translateX: roadTranslateX }] },
          ]}
        >
          {Array.from({ length: 40 }).map((_, i) => (
            <View key={i} style={styles.roadDashBar} />
          ))}
        </Animated.View>
      </View>

      {/* Animated Rider Container (.ui-ride) */}
      <Animated.View
        style={[
          styles.rideWrapper,
          { transform: [{ translateX: rideX }] },
        ]}
      >
        {Platform.OS === "web" ? (
          <div style={{ position: "relative", width: 53, height: 44 }}>
            {/* Wind Gusts SVG */}
            <svg
              className="ui-ride-wind"
              width="26"
              height="44"
              viewBox="0 0 26 44"
              fill="none"
              stroke="rgba(38, 53, 40, 0.28)"
              strokeWidth="1.8"
              strokeLinecap="round"
              style={{ position: "absolute", left: -28, top: 0 }}
            >
              <path d="M12 9h10" />
              <path d="M6 21h14" />
              <path d="M13 31h8" />
            </svg>

            {/* Canonical GoServe Rider & Electric Scooter SVG */}
            <svg
              width="53"
              height="44"
              viewBox="0 0 48 40"
              fill="none"
              stroke={Palette.forestGreen}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ position: "absolute", left: 0, top: 0 }}
            >
              {/* Soft Lime Delivery Backpack */}
              <rect
                x="3"
                y="11"
                width="11"
                height="11"
                rx="1.5"
                fill={Palette.accentLimeSoft || "#D4E5A3"}
              />
              {/* Rider Head */}
              <circle cx="22" cy="6.5" r="3.5" />
              {/* Torso & Arms */}
              <path d="M21 11l-2 12" />
              <path d="M21 13.5l10 4.5" />
              <path d="M19 23l7 1 1 7" />
              {/* Frame Lines */}
              <path d="M8 24h13" />
              <path d="M10 32l3-8" />
              <path d="M15 32h12l5-14" />
              <path d="M29.5 18h5.5" />
              <path d="M33 18l5 14" />

              {/* Front Wheel (cx=38, cy=32, r=5) with spokes */}
              <g className="ui-wheel" style={{ transformOrigin: "38px 32px" }}>
                <circle cx="38" cy="32" r="5" fill={Palette.white} />
                <path d="M34.8 32h6.4M38 28.8v6.4" strokeWidth="1.2" />
              </g>

              {/* Rear Wheel (cx=10, cy=32, r=5) with spokes */}
              <g className="ui-wheel" style={{ transformOrigin: "10px 32px" }}>
                <circle cx="10" cy="32" r="5" fill={Palette.white} />
                <path d="M6.8 32h6.4M10 28.8v6.4" strokeWidth="1.2" />
              </g>
            </svg>
          </div>
        ) : (
          /* Native fallback */
          <View style={styles.nativeRiderContainer}>
            <View style={styles.nativeHotBox} />
            <View style={styles.nativeRiderBody} />
            <Animated.View
              style={[
                styles.nativeWheel,
                { left: 6, transform: [{ rotate: spinInterpolate }] },
              ]}
            >
              <View style={styles.spokeH} />
              <View style={styles.spokeV} />
            </Animated.View>
            <Animated.View
              style={[
                styles.nativeWheel,
                { right: 6, transform: [{ rotate: spinInterpolate }] },
              ]}
            >
              <View style={styles.spokeH} />
              <View style={styles.spokeV} />
            </Animated.View>
          </View>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  laneContainer: {
    height: 52,
    width: "100%",
    position: "relative",
    overflow: "hidden",
    justifyContent: "flex-end",
    alignItems: "center",
    marginVertical: 12,
  },
  roadTrackWrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 2,
    height: 2,
    overflow: "hidden",
  },
  roadDashes: {
    flexDirection: "row",
    width: 600,
    height: 2,
  },
  roadDashBar: {
    width: 10,
    height: 2,
    backgroundColor: "rgba(38, 53, 40, 0.25)",
    marginRight: 8,
  },
  rideWrapper: {
    position: "absolute",
    bottom: 3,
    width: 53,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  nativeRiderContainer: {
    width: 53,
    height: 44,
    position: "relative",
  },
  nativeHotBox: {
    position: "absolute",
    left: 3,
    top: 11,
    width: 11,
    height: 11,
    borderRadius: 2,
    backgroundColor: Palette.accentLimeSoft || "#D4E5A3",
    borderWidth: 1.5,
    borderColor: Palette.forestGreen,
  },
  nativeRiderBody: {
    position: "absolute",
    left: 18,
    top: 3,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Palette.forestGreen,
  },
  nativeWheel: {
    position: "absolute",
    bottom: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Palette.forestGreen,
    backgroundColor: Palette.white,
    alignItems: "center",
    justifyContent: "center",
  },
  spokeH: {
    position: "absolute",
    width: 6,
    height: 1,
    backgroundColor: Palette.forestGreen,
  },
  spokeV: {
    position: "absolute",
    width: 1,
    height: 6,
    backgroundColor: Palette.forestGreen,
  },
});
