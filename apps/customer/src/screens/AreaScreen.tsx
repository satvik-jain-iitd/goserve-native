import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Easing,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoButton, GoIcon } from "@goserve/ui-components";
import { TornTop } from "@goserve/ui-components";

export interface AreaScreenProps {
  initialPin?: string | null;
  onSelectPin: (pin: string, areaName: string, landmark: string) => void;
}

interface HubInfo {
  pincode: string;
  name: string;
  eta: string;
  landmark: string;
  isServiced: boolean;
}

const SUPPORTED_HUBS: HubInfo[] = [
  {
    pincode: "110092",
    name: "Laxmi Nagar & Vikas Marg",
    eta: "14 MINS",
    landmark: "Hub #1 (Near Laxmi Nagar Metro Gate 2)",
    isServiced: true,
  },
  {
    pincode: "110051",
    name: "Preet Vihar & Nirman Vihar",
    eta: "16 MINS",
    landmark: "Hub #1 Satellite (Near Swasthya Vihar)",
    isServiced: true,
  },
  {
    pincode: "110031",
    name: "Shakarpur & Mother Dairy Road",
    eta: "18 MINS",
    landmark: "Hub #1 East (Near School Block)",
    isServiced: true,
  },
];

// GoServe's signature geometric zigzag divider
const GoZigZagDivider: React.FC = () => {
  return (
    <View style={styles.zigzagContainer}>
      {Array.from({ length: 16 }).map((_, i) => (
        <View key={i} style={styles.zigzagTooth} />
      ))}
    </View>
  );
};

export const AreaScreen: React.FC<AreaScreenProps> = ({
  initialPin = "110092",
  onSelectPin,
}) => {
  const insets = useSafeAreaInsets();
  const [pinText, setPinText] = useState(initialPin || "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notified, setNotified] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  const inputRef = useRef<any>(null);

  // Motion Graphics & Animation Values
  const headerAnim = useRef(new Animated.Value(0)).current; // 0 -> 1 fade + slide down
  const slipRiseAnim = useRef(new Animated.Value(40)).current; // 40 -> 0 slide up (ui-rise)
  const slipOpacityAnim = useRef(new Animated.Value(0)).current; // 0 -> 1 fade
  const footerAnim = useRef(new Animated.Value(0)).current; // 0 -> 1 fade
  const pulseAnim = useRef(new Animated.Value(0.45)).current; // 0.45 -> 1.0 live indicator pulse (ui-pulse)
  const shakeAnim = useRef(new Animated.Value(0)).current; // horizontal shake on error
  const stampAnim = useRef(new Animated.Value(0)).current; // stamp pop for hub card
  const radarAnim = useRef(new Animated.Value(0)).current; // radar wave expanding

  // 6 separate animated scale values for each pin digit box
  const digitScales = useRef([
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
  ]).current;

  // Staggered Entrance Animation on Mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerAnim, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(slipRiseAnim, {
        toValue: 0,
        tension: 40,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(slipOpacityAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(footerAnim, {
        toValue: 1,
        duration: 500,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Looping Live Pulse Animation for 14-min SLA pill (GoServe ui-pulse)
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.0,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Looping Radar Wave animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(radarAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(radarAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const matchedHub = SUPPORTED_HUBS.find((h) => h.pincode === pinText);
  const isSixDigits = /^\d{6}$/.test(pinText);
  const isOutOfArea = isSixDigits && !matchedHub;

  // Trigger stamp animation when a matched hub is confirmed
  useEffect(() => {
    if (matchedHub) {
      stampAnim.setValue(0);
      Animated.spring(stampAnim, {
        toValue: 1,
        tension: 55,
        friction: 6,
        useNativeDriver: true,
      }).start();
    }
  }, [matchedHub?.pincode]);

  // Animate specific digit box on type
  const triggerDigitPop = (index: number) => {
    if (index >= 0 && index < 6) {
      digitScales[index].setValue(1.28);
      Animated.spring(digitScales[index], {
        toValue: 1,
        friction: 4,
        tension: 50,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleTextChange = (val: string) => {
    const cleaned = val.replace(/\D/g, "").slice(0, 6);
    if (cleaned.length > pinText.length) {
      triggerDigitPop(cleaned.length - 1);
    }
    setPinText(cleaned);
    setErrorMessage(null);
    setNotified(false);
  };

  const triggerErrorShake = (msg: string) => {
    setErrorMessage(msg);
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -3, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleSelectHub = (hub: HubInfo) => {
    setPinText(hub.pincode);
    setErrorMessage(null);
    // Cascade pop animation through the 6 digit boxes
    hub.pincode.split("").forEach((_, i) => {
      setTimeout(() => triggerDigitPop(i), i * 40);
    });
  };

  const handleConfirmPin = () => {
    if (!isSixDigits) {
      triggerErrorShake("A pin code is six digits.");
      return;
    }

    if (isOutOfArea) {
      triggerErrorShake("Outside GoServe 2.5km delivery radius.");
      Alert.alert(
        "Outside 2.5km Delivery Radius",
        `Pincode ${pinText} is outside our current 15-minute dark kitchen coverage. Tap 'Notify Me' below to be alerted when GoServe expands to your area!`,
        [{ text: "OK" }]
      );
      return;
    }

    if (matchedHub) {
      setIsConnecting(true);
      // Brief animated landing transition (ui-mark-land)
      setTimeout(() => {
        setIsConnecting(false);
        onSelectPin(matchedHub.pincode, matchedHub.name, matchedHub.landmark);
      }, 350);
    }
  };

  const handleNotifyMe = () => {
    setNotified(true);
    Alert.alert(
      "Notification Registered!",
      `We saved pincode ${pinText}. You will receive a WhatsApp update when GoServe opens a dark kitchen near your locality!`
    );
  };

  // Interpolated animations
  const headerTranslateY = headerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-24, 0],
  });

  const radarScale = radarAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.1],
  });

  const radarOpacity = radarAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.7, 0.3, 0],
  });

  const stampScale = stampAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 20) + 16,
            paddingBottom: Math.max(insets.bottom, 20) + 16,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Animated Landing Header */}
        <Animated.View
          style={[
            styles.landingHeader,
            {
              opacity: headerAnim,
              transform: [{ translateY: headerTranslateY }],
            },
          ]}
        >
          <Image
            source={{
              uri: "https://raw.githubusercontent.com/satvik-jain-iitd/GoServe/dev/app/public/brand/lockup-day.png",
            }}
            style={styles.logoImage}
            resizeMode="contain"
          />

          {/* Signature ZigZag Brand Separator */}
          <GoZigZagDivider />

          <Text style={styles.kickerText}>
            HOT MEALS FROM OUR DARK KITCHEN · 14-MIN DELIVERY
          </Text>
        </Animated.View>

        {/* Animated Tactile Paper Slip Card (ui-rise) */}
        <Animated.View
          style={[
            styles.paperSlip,
            {
              opacity: slipOpacityAnim,
              transform: [{ translateY: slipRiseAnim }],
            },
          ]}
        >
          {/* Signature Torn Top Perforated Sawtooth (origin/main:app/src/ui/index.tsx) */}
          <TornTop style={styles.tornTop} fillColor={Palette.white} strokeColor="rgba(38, 53, 40, 0.1)" />

          <View style={styles.slipBody}>
            {/* Tag row with Live Pulse SLA Indicator */}
            <View style={styles.slipHeadRow}>
              <View style={styles.tagBadge}>
                <Text style={styles.tagBadgeText}>PIN CODE</Text>
              </View>

              <View style={styles.liveIndicatorBadge}>
                <Animated.View style={[styles.liveDot, { opacity: pulseAnim }]} />
                <Text style={styles.darkKitchenTag}>EAST DELHI HUB #1</Text>
              </View>
            </View>

            {/* Slip Title */}
            <Text style={styles.slipTitle}>Where do we deliver?</Text>

            {/* Field: Interactive 6-Digit Segmented PIN Visualizer */}
            <Animated.View
              style={[
                styles.fieldContainer,
                { transform: [{ translateX: shakeAnim }] },
              ]}
            >
              <Text style={styles.fieldLabel}>YOUR 6-DIGIT PIN CODE</Text>

              {/* Hidden Actual Input */}
              <TextInput
                ref={inputRef}
                style={styles.hiddenInput}
                keyboardType="number-pad"
                maxLength={6}
                value={pinText}
                onChangeText={handleTextChange}
                autoFocus
              />

              {/* Segmented 6-Box Animated Digit Display */}
              <TouchableOpacity
                activeOpacity={1}
                onPress={() => inputRef.current?.focus()}
                style={styles.digitBoxesRow}
              >
                {Array.from({ length: 6 }).map((_, index) => {
                  const digit = pinText[index] || "";
                  const isCurrent = index === pinText.length;
                  const isFilled = !!digit;
                  const scale = digitScales[index];

                  return (
                    <Animated.View
                      key={index}
                      style={[
                        styles.digitBox,
                        isFilled && styles.digitBoxFilled,
                        isCurrent && styles.digitBoxCurrent,
                        errorMessage && styles.digitBoxError,
                        { transform: [{ scale }] },
                      ]}
                    >
                      <Text
                        style={[
                          styles.digitText,
                          isFilled && styles.digitTextFilled,
                          errorMessage && styles.digitTextError,
                        ]}
                      >
                        {digit || (isCurrent ? "|" : "•")}
                      </Text>
                    </Animated.View>
                  );
                })}
              </TouchableOpacity>
            </Animated.View>

            {/* Error Message with Fade */}
            {errorMessage && (
              <Text style={styles.fieldErrorText}>{errorMessage}</Text>
            )}

            {/* Animated Serviced Hub Confirmation Card */}
            {matchedHub && (
              <Animated.View
                style={[
                  styles.servicedHubCard,
                  {
                    transform: [{ scale: stampScale }],
                  },
                ]}
              >
                <View style={styles.radarWrapper}>
                  <Animated.View
                    style={[
                      styles.radarPulse,
                      {
                        transform: [{ scale: radarScale }],
                        opacity: radarOpacity,
                      },
                    ]}
                  />
                  <View style={{ alignItems: "center", justifyContent: "center" }}>
                    <GoIcon.Lightning size={16} color={Palette.forestGreen} />
                  </View>
                </View>

                <View style={styles.servicedHubDetails}>
                  <View style={styles.hubTitleRow}>
                    <Text style={styles.servicedHubTitle}>
                      {matchedHub.name}
                    </Text>
                    <View style={styles.slaBadge}>
                      <Text style={styles.slaBadgeText}>{matchedHub.eta}</Text>
                    </View>
                  </View>
                  <Text style={styles.servicedHubSub}>
                    {matchedHub.landmark}
                  </Text>
                </View>
              </Animated.View>
            )}

            {/* Unserviceable Warning Notice */}
            {isOutOfArea && (
              <View style={styles.outOfAreaCard}>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                  <GoIcon.Pin size={16} color={Palette.error} style={{ marginRight: 6 }} />
                  <Text style={styles.outOfAreaTitle}>
                    Outside 2.5km Delivery Radius
                  </Text>
                </View>
                <Text style={styles.outOfAreaDesc}>
                  Not in {pinText} yet. We strictly deliver within 2.5km of our dark kitchens to guarantee piping-hot food in under 15 minutes. We add new hubs regularly.
                </Text>
                <TouchableOpacity
                  style={[styles.notifyBtn, notified && styles.notifyBtnDone]}
                  onPress={handleNotifyMe}
                  disabled={notified}
                >
                  <Text style={styles.notifyBtnText}>
                    {notified ? "Saved! We will notify you" : "Notify Me When Available"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Quick Hub Chips */}
            <View style={styles.quickHubsSection}>
              <Text style={styles.quickHubsLabel}>
                QUICK SELECT SERVICED AREAS:
              </Text>
              <View style={styles.hubChipsRow}>
                {SUPPORTED_HUBS.map((hub) => {
                  const isSelected = pinText === hub.pincode;
                  return (
                    <TouchableOpacity
                      key={hub.pincode}
                      activeOpacity={0.7}
                      onPress={() => handleSelectHub(hub)}
                      style={[
                        styles.hubChip,
                        isSelected && styles.hubChipSelected,
                      ]}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <GoIcon.Lightning
                          size={12}
                          color={isSelected ? Palette.forestGreen : Palette.textMuted}
                          style={{ marginRight: 3 }}
                        />
                        <Text
                          style={[
                            styles.hubChipPin,
                            isSelected && styles.hubChipPinSelected,
                          ]}
                        >
                          {hub.pincode}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.hubChipName,
                          isSelected && styles.hubChipNameSelected,
                        ]}
                      >
                        {hub.name.split("&")[0].trim()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Action CTA with Loading & Touch Spring Feedback */}
            <GoButton
              title={isConnecting ? "Connecting to Kitchen Hub..." : "See the menu →"}
              size="lg"
              variant="primary"
              loading={isConnecting}
              onPress={handleConfirmPin}
              style={styles.ctaButton}
            />
          </View>
        </Animated.View>

        {/* Animated Landing Footer */}
        <Animated.View style={[styles.landingFooter, { opacity: footerAnim }]}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
            <GoIcon.Lightning size={12} color={Palette.forestGreen} style={{ marginRight: 4 }} />
            <Text style={styles.footerKicker}>
              14-MIN GUARANTEE · 100% PURE VEG · CASH & UPI AT DOOR
            </Text>
          </View>
          <Text style={styles.footerSubText}>
            Fresh homestyle food cooked in hyper-local kitchens
          </Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.md,
    justifyContent: "space-between",
  },
  landingHeader: {
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  logoImage: {
    width: 260,
    height: 42,
    marginBottom: 4,
  },
  zigzagContainer: {
    flexDirection: "row",
    overflow: "hidden",
    height: 8,
    width: 140,
    alignSelf: "center",
    marginVertical: 8,
  },
  zigzagTooth: {
    width: 8,
    height: 8,
    backgroundColor: Palette.sage,
    transform: [{ rotate: "45deg" }],
    marginHorizontal: 1,
    marginTop: 4,
  },
  kickerText: {
    ...Typography.caption,
    fontFamily: Typography.price.fontFamily,
    fontSize: 11,
    letterSpacing: 1.2,
    color: Palette.textMuted,
    textAlign: "center",
    fontWeight: "700",
  },
  paperSlip: {
    position: "relative",
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: "rgba(38, 53, 40, 0.1)",
    borderBottomLeftRadius: Radius.sm,
    borderBottomRightRadius: Radius.sm,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    marginTop: 18,
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    marginBottom: Spacing.sm,
  },
  tornTop: {
    position: "absolute",
    top: -9.5,
    left: -1,
    right: -1,
    height: 10,
    ...(Platform.OS === "web" ? ({ width: "calc(100% + 2px)" } as any) : { width: undefined }),
  },
  slipBody: {
    padding: Spacing.lg,
  },
  slipHeadRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  tagBadge: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  tagBadgeText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "900",
    fontSize: 10,
    letterSpacing: 1,
  },
  liveIndicatorBadge: {
    flexDirection: "row",
    alignItems: "center",
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Palette.vegGreen,
    marginRight: 6,
  },
  darkKitchenTag: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  slipTitle: {
    ...Typography.hero,
    fontSize: 24,
    lineHeight: 30,
    color: Palette.ink,
    fontWeight: "900",
    textTransform: "uppercase",
    marginBottom: Spacing.md,
  },
  fieldContainer: {
    marginBottom: Spacing.sm,
  },
  fieldLabel: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  hiddenInput: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
  },
  digitBoxesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginVertical: 4,
  },
  digitBox: {
    flex: 1,
    height: 52,
    borderRadius: Radius.sm, // Square 6px
    backgroundColor: Palette.parchment,
    borderWidth: 1.5,
    borderColor: "rgba(38, 53, 40, 0.14)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  digitBoxFilled: {
    borderColor: Palette.deepGreen,
    backgroundColor: "#F4F7F2",
  },
  digitBoxCurrent: {
    borderColor: Palette.deepGreen,
    backgroundColor: Palette.white,
    shadowOpacity: 0.12,
    elevation: 2,
  },
  digitBoxError: {
    borderColor: "#DC2626",
    backgroundColor: "#FEF2F2",
  },
  digitText: {
    ...Typography.price,
    fontSize: 22,
    fontWeight: "800",
    color: "rgba(38, 53, 40, 0.3)",
  },
  digitTextFilled: {
    color: Palette.ink,
    fontWeight: "900",
  },
  digitTextError: {
    color: "#DC2626",
  },
  fieldErrorText: {
    ...Typography.caption,
    color: "#DC2626",
    fontWeight: "700",
    fontSize: 12,
    marginBottom: 8,
  },
  servicedHubCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#DCFCE7",
    borderRadius: Radius.sm, // Square 6px
    padding: Spacing.sm + 4,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: "rgba(22, 101, 52, 0.2)",
  },
  radarWrapper: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    marginRight: 10,
  },
  radarPulse: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(22, 163, 74, 0.4)",
  },
  servicedHubIcon: {
    fontSize: 20,
  },
  servicedHubDetails: {
    flex: 1,
  },
  hubTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  servicedHubTitle: {
    ...Typography.bodyMedium,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 13,
    flex: 1,
  },
  slaBadge: {
    backgroundColor: Palette.deepGreen,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs, // Owner mandate: square 4px
    marginLeft: 6,
  },
  slaBadgeText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "900",
    fontSize: 9,
    letterSpacing: 0.5,
  },
  servicedHubSub: {
    ...Typography.caption,
    color: "#166534",
    fontSize: 11,
    marginTop: 2,
  },
  outOfAreaCard: {
    backgroundColor: "#FEF2F2",
    borderRadius: Radius.sm, // Square 6px
    borderWidth: 1,
    borderColor: "#FCA5A5",
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  outOfAreaTitle: {
    ...Typography.bodyMedium,
    color: "#991B1B",
    fontWeight: "800",
    fontSize: 13,
  },
  outOfAreaDesc: {
    ...Typography.caption,
    color: "#7F1D1D",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  notifyBtn: {
    backgroundColor: Palette.ink,
    borderRadius: Radius.sm,
    paddingVertical: 8,
    alignItems: "center",
    marginTop: 10,
  },
  notifyBtnDone: {
    backgroundColor: Palette.deepGreen,
  },
  notifyBtnText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "800",
    fontSize: 12,
  },
  quickHubsSection: {
    marginVertical: Spacing.sm,
  },
  quickHubsLabel: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  hubChipsRow: {
    flexDirection: "row",
    gap: 8,
  },
  hubChip: {
    flex: 1,
    backgroundColor: Palette.parchment,
    borderRadius: Radius.sm, // Square 6px
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.12)",
  },
  hubChipSelected: {
    backgroundColor: Palette.deepGreen,
    borderColor: Palette.deepGreen,
  },
  hubChipPin: {
    ...Typography.caption,
    color: Palette.ink,
    fontWeight: "900",
    fontSize: 11,
  },
  hubChipPinSelected: {
    color: Palette.white,
  },
  hubChipName: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    marginTop: 2,
    textAlign: "center",
  },
  hubChipNameSelected: {
    color: Palette.sage,
  },
  ctaButton: {
    marginTop: Spacing.sm,
    width: "100%",
  },
  landingFooter: {
    alignItems: "center",
    marginTop: Spacing.md,
  },
  footerKicker: {
    ...Typography.caption,
    fontFamily: Typography.price.fontFamily,
    color: Palette.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  footerSubText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontSize: 11,
    marginTop: 4,
    fontStyle: "italic",
  },
});
