import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  StyleProp,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { RiderProgressAnimation } from "./RiderProgressAnimation";
import { PinMapScreen, PinLocation } from "./PinMapScreen";
import { TornTop } from "@goserve/ui-components";
import { PinBadge } from "../components/PinBadge";
import { apiClient } from "@goserve/api-client";

const { width } = Dimensions.get("window");

export interface LocationMapScreenProps {
  initialPin?: string;
  onConfirmLocation: (location: {
    pin: string;
    locality: string;
    address: string;
    landmark: string;
  }) => void;
  onBack?: () => void;
  onSelectAddress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// Flat full-width hairline divider replacing bumpy sawtooth
const FlatDivider: React.FC = () => {
  return <View style={styles.flatDivider} />;
};

/**
 * Story S2 (XS/S): Location Screen with 1:1 Canonical Rider Motion Graphic & Interactive Pin Map
 * Reference: origin/main:app/src/screens/AreaScreen.tsx & PinMapScreen.tsx & ui.css:1029-1049
 *
 * Sequence of Events:
 * 1. Screen opens -> Rider rides in from left (-220px) to center in 1.2s.
 * 2. Buttons are hidden (ui-await) during the 1.2s motion.
 * 3. Rider halts at center -> Buttons fade in smoothly (ui-arrive):
 *    - "Use my current location" (Primary green button, square 6px)
 *    - "Search for my address" (Ghost outline button, square 6px)
 * 4. User taps location -> Interactive Map opens (`PinMapScreen`):
 *    - Map surface is draggable/panning to set exact pin (fixing GPS 25-50m inaccuracy).
 *    - User confirms pin location.
 * 5. Screen transitions to "finding" phase:
 *    - Title: "Finding your kitchen"
 *    - Subtitle: "Your address is saved. The menu opens in a moment."
 *    - Rider rides OUT from center to right (+240px) in 800ms.
 *    - Menu data is preloaded in background during the 800ms ride out.
 * 6. Exactly on 800ms exit, transitions instantly to HomeScreen with ZERO waiting screen.
 */
export const LocationMapScreen: React.FC<LocationMapScreenProps> = ({
  initialPin = "800001",
  onConfirmLocation,
  onBack,
  onSelectAddress,
  style,
  testID = "location-map-screen",
}) => {
  const insets = useSafeAreaInsets();

  // Lifecycle states: "ask" | "map" | "finding"
  const [viewMode, setViewMode] = useState<"ask" | "map" | "finding">("ask");

  // Rider Motion Stage: "in" (1.2s ride in) | "wait" (halted at center) | "out" (800ms ride out)
  const [riderPhase, setRiderPhase] = useState<"in" | "wait" | "out">("in");
  const [buttonsVisible, setButtonsVisible] = useState(false);
  const [findingKitchen, setFindingKitchen] = useState(false);
  const [locating, setLocating] = useState(false);

  // Selected Location (default calibrated for Patna cloud kitchen launch)
  const [selectedLocation, setSelectedLocation] = useState({
    pin: initialPin || "800001",
    locality: "Boring Road, Patna",
    address: "Boring Road Crossing, Near AN College, Patna, Bihar 800001",
    landmark: "Hub #1 (Central Patna)",
  });

  // Motion Animations
  const riseAnim = useRef(new Animated.Value(24)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const buttonFadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Slip entrance transition
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.spring(riseAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Start background preload of menu immediately so 0 latency exists on exit
    apiClient.getMenu().catch(() => {});

    // Safety fallback: guarantee buttons appear even if animation was interrupted or backgrounded
    const safetyTimer = setTimeout(() => {
      setButtonsVisible(true);
      Animated.timing(buttonFadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }, 1400);

    return () => clearTimeout(safetyTimer);
  }, []);

  // Called when 1.2s ride in finishes and rider halts at center
  const handleReachedCenter = () => {
    setRiderPhase("wait");
    setButtonsVisible(true);
    Animated.timing(buttonFadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  // Called when user taps "Use my current location" or "Search for my address"
  const handleProceedLocation = (isSearch = false) => {
    if (isSearch && onSelectAddress) {
      onSelectAddress();
      return;
    }
    // Open interactive map so user can set/verify exact pin
    setViewMode("map");
  };

  // Called when user confirms their exact pin on the interactive map
  const handleMapConfirm = (loc: PinLocation) => {
    setSelectedLocation({
      pin: loc.pin,
      locality: loc.area,
      address: loc.street,
      landmark: "Central Patna Hub",
    });

    // Start background preload of menu
    apiClient.getMenu().catch(() => {});

    // Transition to ride-out phase
    setViewMode("finding");
    setFindingKitchen(true);
    setRiderPhase("out");
  };

  // Called when 800ms ride out finishes
  const handleReachedRight = () => {
    onConfirmLocation(selectedLocation);
  };

  // If interactive map is active, display PinMapScreen with exact pin adjustment
  if (viewMode === "map") {
    return (
      <View style={[styles.screenContainer, style]} testID={testID}>
        <StatusBar style="dark" />
        <PinMapScreen
          initialLocation={{
            pin: selectedLocation.pin,
            area: selectedLocation.locality,
            street: selectedLocation.address,
            latitude: 25.6120,
            longitude: 85.1215,
          }}
          onBack={() => setViewMode("ask")}
          onSearch={() => {
            if (onSelectAddress) onSelectAddress();
          }}
          onConfirmLocation={handleMapConfirm}
        />
      </View>
    );
  }

  return (
    <View style={[styles.screenContainer, style]} testID={testID}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingTop: Math.max(insets.top, 20) + 12,
            paddingBottom: viewMode === "ask" ? 160 : Math.max(insets.bottom, 20) + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Header */}
        <View style={styles.header}>
          <Image
            source={{
              uri: "https://raw.githubusercontent.com/satvik-jain-iitd/GoServe/dev/app/public/brand/lockup-day.png",
            }}
            style={styles.logo}
            resizeMode="contain"
          />
          <FlatDivider />
          <Text style={styles.kicker}>
            Hot meals from our kitchen for you in 20 mins
          </Text>
        </View>

        {/* Paper Slip Card */}
        <Animated.View
          style={[
            styles.slipCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: riseAnim }],
            },
          ]}
        >
          {/* Signature Torn Top Perforated Sawtooth (origin/main:app/src/ui/index.tsx) */}
          <TornTop style={styles.tornTop} fillColor="#FDFCFA" strokeColor="#D2D6CC" />

          {viewMode === "finding" || findingKitchen ? (
            /* Finding Kitchen Phase (Ride Out) */
            <View style={styles.slipContent}>
              <Text style={styles.title}>Finding your kitchen</Text>
              <Text style={styles.subtitle}>
                Your address is saved. {"\n"}The menu opens in a moment.
              </Text>

              {/* Centered Hero Pin Badge (96x96 square lime badge matching BellBadge) */}
              <View style={styles.badgeSection}>
                <PinBadge size={96} />
              </View>

              {/* Canonical Rider Lane in Ride-Out Mode */}
              <RiderProgressAnimation
                how="out"
                onReachedRight={handleReachedRight}
              />
            </View>
          ) : (
            /* Ask Phase: Where does the food go? (Ride In -> Center Halt) */
            <View style={styles.slipContent}>
              <Text style={styles.title}>Where does the food go?</Text>
              <Text style={styles.subtitle}>
                We use it only to find your address {"\n"}and the kitchen near you.
              </Text>

              {/* Centered Hero Pin Badge (96x96 square lime badge matching BellBadge) */}
              <View style={styles.badgeSection}>
                <PinBadge size={96} />
              </View>

              {/* Canonical Rider Lane: Rides in 1.2s then waits at center (same height as alert card) */}
              <RiderProgressAnimation
                how={riderPhase === "out" ? "out" : riderPhase}
                onReachedCenter={handleReachedCenter}
                onReachedRight={handleReachedRight}
              />
            </View>
          )}
        </Animated.View>

        {/* Clean Paper Slip Bottom Accent */}
        <View style={styles.slipFooterDecor} />
      </ScrollView>

      {/* Bottom Docked CTA Bar: Primary CTA at bottom (closest to thumb), Alternative on top */}
      {viewMode === "ask" && (
        <Animated.View
          style={[
            styles.bottomCtaContainer,
            {
              paddingBottom: Math.max(insets.bottom, 16) + 4,
              opacity: buttonFadeAnim,
            },
          ]}
        >
          {/* Alternative Option ON TOP: Search for my address (Square 6px) */}
          <TouchableOpacity
            style={styles.ghostButton}
            onPress={() => handleProceedLocation(true)}
            activeOpacity={0.75}
            testID="search-address-button"
            accessibilityRole="button"
            accessibilityLabel="Search for my address"
          >
            <Text style={styles.ghostButtonText}>Search for my address</Text>
          </TouchableOpacity>

          {/* Primary Action AT BOTTOM: Use my current location (Square 6px, closest to thumb) */}
          <TouchableOpacity
            style={[styles.primaryButton, locating && styles.disabledButton]}
            onPress={() => handleProceedLocation(false)}
            disabled={locating}
            activeOpacity={0.88}
            testID="use-location-button"
            accessibilityRole="button"
            accessibilityLabel="Use my current location"
          >
            <Text style={styles.primaryButtonText}>
              {locating ? "Finding your kitchen…" : "Use my current location"}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  scrollContainer: {
    paddingHorizontal: Spacing.md,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.sm,
    width: "100%",
  },
  logo: {
    width: 260,
    height: 42,
  },
  flatDivider: {
    width: "100%",
    maxWidth: 320,
    height: 1,
    backgroundColor: "rgba(38, 53, 40, 0.15)",
    marginVertical: 10,
  },
  kicker: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
    letterSpacing: 0.4,
    textAlign: "center",
  },
  slipCard: {
    position: "relative",
    width: "100%",
    maxWidth: 390,
    alignSelf: "center",
    marginHorizontal: "auto",
    backgroundColor: "#FDFCFA",
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: "#D2D6CC",
    borderBottomLeftRadius: Radius.sm,
    borderBottomRightRadius: Radius.sm,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 6,
    marginTop: 18,
    marginBottom: Spacing.sm,
  },
  tornTop: {
    position: "absolute",
    top: -9.5,
    left: -1.5,
    right: -1.5,
    height: 10,
    ...(Platform.OS === "web" ? ({ width: "calc(100% + 3px)" } as any) : { width: undefined }),
  },
  slipContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg + 4,
    alignItems: "center",
    width: "100%",
  },
  title: {
    fontFamily: FontFamilies.display,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.ink,
    letterSpacing: -0.4,
    marginBottom: 6,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    lineHeight: 19,
    color: Palette.textMuted,
    textAlign: "center",
    marginBottom: Spacing.md,
    paddingHorizontal: 8,
  },
  badgeSection: {
    marginVertical: Spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomCtaContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    maxWidth: 440,
    marginHorizontal: "auto",
    backgroundColor: Palette.cream,
    paddingHorizontal: Spacing.md,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.08)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8,
    gap: 8,
  },
  primaryButton: {
    width: "100%",
    height: 50,
    backgroundColor: Palette.forestGreen,
    borderRadius: Radius.sm, // Strict 6px square corners (Radius.sm)
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Palette.forestGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryButtonText: {
    color: Palette.white,
    fontSize: 15.5,
    fontFamily: FontFamilies.sans,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  ghostButton: {
    width: "100%",
    height: 48,
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Strict 6px square corners (Radius.sm)
    borderWidth: 1.5,
    borderColor: "rgba(38, 53, 40, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  ghostButtonText: {
    color: Palette.ink,
    fontSize: 14.5,
    fontFamily: FontFamilies.sans,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.7,
  },
  slipFooterDecor: {
    height: 16,
  },
});
