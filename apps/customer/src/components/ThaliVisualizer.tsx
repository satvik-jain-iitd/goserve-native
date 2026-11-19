import React, { useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Platform,
  Animated,
  Easing,
  StyleProp,
  ViewStyle,
  Image,
} from "react-native";
import { Palette } from "@goserve/design-system";

export interface ThaliVisualizerProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// Canonical image assets from origin/main:app/public/brand/thali/
const P_IMG = require("../../assets/brand/thali/p.png");
const ROTIS_IMG = require("../../assets/brand/thali/rotis.png");
const RICE_IMG = require("../../assets/brand/thali/rice.png");
const DAL_IMG = require("../../assets/brand/thali/dal.png");
const PANEER_IMG = require("../../assets/brand/thali/paneer.png");
const RAITA_IMG = require("../../assets/brand/thali/raita.png");
const SALAD_IMG = require("../../assets/brand/thali/salad.png");

// Canonical 1:1 CSS Keyframes from origin/main:app/src/ui/ui.css:978-997
const THALI_CSS = `
.ui-thali { position: relative; width: 210px; aspect-ratio: 295 / 348; margin: 0; }
.ui-thali img, .ui-thali svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
@keyframes gs-th-plate { 0%, 2.5% { opacity: 0; transform: scale(.55) rotate(-25deg); } 8.33% { opacity: 1; transform: scale(1.03) rotate(0deg); } 10.83%, 85% { opacity: 1; transform: none; } 95%, 100% { opacity: 0; transform: none; } }
.ui-thali .p { transform-origin: 50% 58.3%; animation: gs-th-plate 6s infinite both; }
@keyframes gs-th-rotis { 0%, 11.67% { opacity: 0; transform: scale(.2); } 16.33% { opacity: 1; transform: scale(1.1); } 18.33%, 85% { opacity: 1; transform: none; } 95%, 100% { opacity: 0; transform: none; } }
.ui-thali .rotis { transform-origin: 25.9% 69.1%; animation: gs-th-rotis 6s infinite both; }
@keyframes gs-th-rice { 0%, 15.33% { opacity: 0; transform: scale(.2); } 20.0% { opacity: 1; transform: scale(1.1); } 22.0%, 85% { opacity: 1; transform: none; } 95%, 100% { opacity: 0; transform: none; } }
.ui-thali .rice { transform-origin: 58.9% 76.6%; animation: gs-th-rice 6s infinite both; }
@keyframes gs-th-dal { 0%, 19.0% { opacity: 0; transform: scale(.2); } 23.67% { opacity: 1; transform: scale(1.1); } 25.67%, 85% { opacity: 1; transform: none; } 95%, 100% { opacity: 0; transform: none; } }
.ui-thali .dal { transform-origin: 34.7% 38.9%; animation: gs-th-dal 6s infinite both; }
@keyframes gs-th-paneer { 0%, 22.67% { opacity: 0; transform: scale(.2); } 27.33% { opacity: 1; transform: scale(1.1); } 29.33%, 85% { opacity: 1; transform: none; } 95%, 100% { opacity: 0; transform: none; } }
.ui-thali .paneer { transform-origin: 65.3% 38.9%; animation: gs-th-paneer 6s infinite both; }
@keyframes gs-th-raita { 0%, 26.33% { opacity: 0; transform: scale(.2); } 31.0% { opacity: 1; transform: scale(1.1); } 33.0%, 85% { opacity: 1; transform: none; } 95%, 100% { opacity: 0; transform: none; } }
.ui-thali .raita { transform-origin: 78.7% 59.4%; animation: gs-th-raita 6s infinite both; }
@keyframes gs-th-salad { 0%, 30.0% { opacity: 0; transform: scale(.2); } 34.67% { opacity: 1; transform: scale(1.1); } 36.67%, 85% { opacity: 1; transform: none; } 95%, 100% { opacity: 0; transform: none; } }
.ui-thali .salad { transform-origin: 47.3% 57.1%; animation: gs-th-salad 6s infinite both; }
@keyframes gs-th-steam { 0%, 37.83% { opacity: 0; transform: translateY(12px); } 49.5%, 85% { opacity: 1; transform: none; } 95%, 100% { opacity: 0; transform: none; } }
.ui-thali .steam { animation: gs-th-steam 6s infinite both; }
.ui-thali .steam path { fill: none; stroke: rgba(38, 53, 40, 0.4); stroke-width: 2.6; stroke-linecap: round; }
`;

/**
 * ThaliVisualizer: 1:1 Canonical GoServe Thali Motion Graphic
 * Reference: origin/main:app/src/ui/Thali.tsx & app/src/ui/ui.css:978-997
 * Boards: O0g-F & SP1 (stories 1374, 1385)
 * - 210px wide with aspect ratio 295 / 348
 * - 7 layered images: plate (p), rotis, rice, dal, paneer, raita, salad
 * - 3-path rising steam SVG
 * - 6s continuous CSS loop: plate turns in (-25deg -> 0deg), dishes pop in staggered, steam rises, stands whole, loops
 */
export const ThaliVisualizer: React.FC<ThaliVisualizerProps> = ({
  size = 210,
  style,
  testID = "thali-visualizer",
}) => {
  const height = (size * 348) / 295;

  // React Native Animated Fallback for Native platforms
  const plateScale = useRef(new Animated.Value(0.55)).current;
  const plateRot = useRef(new Animated.Value(-25)).current;
  const plateOpacity = useRef(new Animated.Value(0)).current;

  const rotisScale = useRef(new Animated.Value(0.2)).current;
  const rotisOpacity = useRef(new Animated.Value(0)).current;

  const riceScale = useRef(new Animated.Value(0.2)).current;
  const riceOpacity = useRef(new Animated.Value(0)).current;

  const dalScale = useRef(new Animated.Value(0.2)).current;
  const dalOpacity = useRef(new Animated.Value(0)).current;

  const paneerScale = useRef(new Animated.Value(0.2)).current;
  const paneerOpacity = useRef(new Animated.Value(0)).current;

  const raitaScale = useRef(new Animated.Value(0.2)).current;
  const raitaOpacity = useRef(new Animated.Value(0)).current;

  const saladScale = useRef(new Animated.Value(0.2)).current;
  const saladOpacity = useRef(new Animated.Value(0)).current;

  const steamY = useRef(new Animated.Value(12)).current;
  const steamOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === "web") return; // CSS handles 60fps on web natively

    const runLoop = () => {
      // Reset
      plateScale.setValue(0.55);
      plateRot.setValue(-25);
      plateOpacity.setValue(0);
      rotisScale.setValue(0.2);
      rotisOpacity.setValue(0);
      riceScale.setValue(0.2);
      riceOpacity.setValue(0);
      dalScale.setValue(0.2);
      dalOpacity.setValue(0);
      paneerScale.setValue(0.2);
      paneerOpacity.setValue(0);
      raitaScale.setValue(0.2);
      raitaOpacity.setValue(0);
      saladScale.setValue(0.2);
      saladOpacity.setValue(0);
      steamY.setValue(12);
      steamOpacity.setValue(0);

      // Plate turns in
      Animated.parallel([
        Animated.timing(plateOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(plateScale, { toValue: 1, friction: 6, useNativeDriver: true }),
        Animated.timing(plateRot, { toValue: 0, duration: 500, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      ]).start();

      // Staggered dish pops
      const dishPop = (opacityAnim: Animated.Value, scaleAnim: Animated.Value, delayMs: number) => {
        setTimeout(() => {
          Animated.parallel([
            Animated.timing(opacityAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
          ]).start();
        }, delayMs);
      };

      dishPop(rotisOpacity, rotisScale, 700);
      dishPop(riceOpacity, riceScale, 920);
      dishPop(dalOpacity, dalScale, 1140);
      dishPop(paneerOpacity, paneerScale, 1360);
      dishPop(raitaOpacity, raitaScale, 1580);
      dishPop(saladOpacity, saladScale, 1800);

      // Steam rises
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(steamOpacity, { toValue: 1, duration: 700, useNativeDriver: true }),
          Animated.timing(steamY, { toValue: 0, duration: 700, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        ]).start();
      }, 2270);
    };

    runLoop();
    const interval = setInterval(runLoop, 6000);
    return () => clearInterval(interval);
  }, []);

  const plateRotInterpolate = plateRot.interpolate({
    inputRange: [-25, 0],
    outputRange: ["-25deg", "0deg"],
  });

  // Web Implementation using direct CSS for 100% authentic fidelity
  if (Platform.OS === "web") {
    return (
      <View
        style={[{ width: size, height, position: "relative" }, style]}
        testID={testID}
      >
        <style dangerouslySetInnerHTML={{ __html: THALI_CSS }} />
        <div
          className="ui-thali"
          style={{ width: size, height, position: "relative" }}
        >
          <img
            className="p"
            src={P_IMG.uri || P_IMG}
            alt="A thali from our kitchen"
          />
          <img
            className="rotis"
            src={ROTIS_IMG.uri || ROTIS_IMG}
            alt=""
            aria-hidden="true"
          />
          <img
            className="rice"
            src={RICE_IMG.uri || RICE_IMG}
            alt=""
            aria-hidden="true"
          />
          <img
            className="dal"
            src={DAL_IMG.uri || DAL_IMG}
            alt=""
            aria-hidden="true"
          />
          <img
            className="paneer"
            src={PANEER_IMG.uri || PANEER_IMG}
            alt=""
            aria-hidden="true"
          />
          <img
            className="raita"
            src={RAITA_IMG.uri || RAITA_IMG}
            alt=""
            aria-hidden="true"
          />
          <img
            className="salad"
            src={SALAD_IMG.uri || SALAD_IMG}
            alt=""
            aria-hidden="true"
          />
          <svg className="steam" viewBox="0 0 295 348" aria-hidden="true">
            <path d="M102.4 95.6 C93.4 81.1 111.4 66.6 102.4 57.9 C96.4 50.7 101.4 43.4 104.4 37.6" />
            <path d="M147.6 87.6 C138.6 70.6 156.6 53.6 147.6 43.4 C141.6 34.9 146.6 26.4 149.6 19.6" />
            <path d="M192.7 95.6 C183.7 81.1 201.7 66.6 192.7 57.9 C186.7 50.7 191.7 43.4 194.7 37.6" />
          </svg>
        </div>
      </View>
    );
  }

  // Native Implementation
  return (
    <View
      style={[{ width: size, height, position: "relative" }, style]}
      testID={testID}
    >
      <Animated.Image
        source={P_IMG}
        style={[
          styles.layer,
          {
            opacity: plateOpacity,
            transform: [
              { scale: plateScale },
              { rotate: plateRotInterpolate },
            ],
          },
        ]}
        resizeMode="contain"
      />
      <Animated.Image
        source={ROTIS_IMG}
        style={[styles.layer, { opacity: rotisOpacity, transform: [{ scale: rotisScale }] }]}
        resizeMode="contain"
      />
      <Animated.Image
        source={RICE_IMG}
        style={[styles.layer, { opacity: riceOpacity, transform: [{ scale: riceScale }] }]}
        resizeMode="contain"
      />
      <Animated.Image
        source={DAL_IMG}
        style={[styles.layer, { opacity: dalOpacity, transform: [{ scale: dalScale }] }]}
        resizeMode="contain"
      />
      <Animated.Image
        source={PANEER_IMG}
        style={[styles.layer, { opacity: paneerOpacity, transform: [{ scale: paneerScale }] }]}
        resizeMode="contain"
      />
      <Animated.Image
        source={RAITA_IMG}
        style={[styles.layer, { opacity: raitaOpacity, transform: [{ scale: raitaScale }] }]}
        resizeMode="contain"
      />
      <Animated.Image
        source={SALAD_IMG}
        style={[styles.layer, { opacity: saladOpacity, transform: [{ scale: saladScale }] }]}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  layer: {
    position: "absolute",
    left: 0,
    top: 0,
    width: "100%",
    height: "100%",
  },
});
