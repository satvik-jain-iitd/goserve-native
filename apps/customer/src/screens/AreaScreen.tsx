import React, { useState } from "react";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoButton } from "@goserve/ui-components";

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
  initialPin,
  onSelectPin,
}) => {
  const insets = useSafeAreaInsets();
  const [pinText, setPinText] = useState(initialPin || "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notified, setNotified] = useState(false);

  const matchedHub = SUPPORTED_HUBS.find((h) => h.pincode === pinText);
  const isSixDigits = /^\d{6}$/.test(pinText);
  const isOutOfArea = isSixDigits && !matchedHub;

  const handleSelectHub = (hub: HubInfo) => {
    setPinText(hub.pincode);
    setErrorMessage(null);
    onSelectPin(hub.pincode, hub.name, hub.landmark);
  };

  const handleConfirmPin = () => {
    if (!isSixDigits) {
      setErrorMessage("A pin code is six digits.");
      return;
    }

    if (isOutOfArea) {
      setErrorMessage(null);
      Alert.alert(
        "📍 Outside 2.5km Delivery Radius",
        `Pincode ${pinText} is outside our current 15-minute dark kitchen coverage. Tap 'Notify Me' below to be alerted when GoServe expands to your area!`,
        [{ text: "OK" }]
      );
      return;
    }

    if (matchedHub) {
      onSelectPin(matchedHub.pincode, matchedHub.name, matchedHub.landmark);
    }
  };

  const handleNotifyMe = () => {
    setNotified(true);
    Alert.alert(
      "Notification Registered! 🔔",
      `We saved pincode ${pinText}. You will receive a WhatsApp message when GoServe opens a dark kitchen near your locality!`
    );
  };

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
        {/* Landing Header */}
        <View style={styles.landingHeader}>
          <Image
            source={require("../../assets/brand/lockup-day.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />

          {/* Signature ZigZag Brand Separator */}
          <GoZigZagDivider />

          <Text style={styles.kickerText}>
            HOT MEALS FROM OUR DARK KITCHEN · 14-MIN DELIVERY
          </Text>
        </View>

        {/* Tactile Paper Slip Card */}
        <View style={styles.paperSlip}>
          {/* Perforated Top Teeth */}
          <View style={styles.perforationRow}>
            {Array.from({ length: 18 }).map((_, i) => (
              <View key={i} style={styles.perforationTooth} />
            ))}
          </View>

          <View style={styles.slipBody}>
            {/* Tag row */}
            <View style={styles.slipHeadRow}>
              <View style={styles.tagBadge}>
                <Text style={styles.tagBadgeText}>PIN CODE</Text>
              </View>
              <Text style={styles.darkKitchenTag}>EAST DELHI HUB #1</Text>
            </View>

            {/* Slip Title */}
            <Text style={styles.slipTitle}>Where do we deliver?</Text>

            {/* Field */}
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>YOUR 6-DIGIT PIN CODE</Text>
              <TextInput
                style={[
                  styles.pinInput,
                  errorMessage && styles.pinInputError,
                  matchedHub && styles.pinInputSuccess,
                ]}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="110092"
                placeholderTextColor={Palette.textMuted}
                value={pinText}
                onChangeText={(val) => {
                  setPinText(val.trim());
                  setErrorMessage(null);
                  setNotified(false);
                }}
              />
            </View>

            {/* Error Message */}
            {errorMessage && (
              <Text style={styles.fieldErrorText}>⚠ {errorMessage}</Text>
            )}

            {/* Serviced Hub Confirmation */}
            {matchedHub && (
              <View style={styles.servicedHubCard}>
                <Text style={styles.servicedHubIcon}>⚡</Text>
                <View style={styles.servicedHubDetails}>
                  <Text style={styles.servicedHubTitle}>
                    {matchedHub.name} · {matchedHub.eta}
                  </Text>
                  <Text style={styles.servicedHubSub}>
                    {matchedHub.landmark}
                  </Text>
                </View>
              </View>
            )}

            {/* Unserviceable Warning Notice */}
            {isOutOfArea && (
              <View style={styles.outOfAreaCard}>
                <Text style={styles.outOfAreaTitle}>
                  📍 Outside 2.5km Delivery Radius
                </Text>
                <Text style={styles.outOfAreaDesc}>
                  Not in {pinText} yet. We strictly deliver within 2.5km to guarantee piping-hot food in under 15 minutes. We add new hubs regularly.
                </Text>
                <TouchableOpacity
                  style={[styles.notifyBtn, notified && styles.notifyBtnDone]}
                  onPress={handleNotifyMe}
                  disabled={notified}
                >
                  <Text style={styles.notifyBtnText}>
                    {notified ? "✓ We will notify you!" : "Notify Me When Available"}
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
                      activeOpacity={0.8}
                      onPress={() => handleSelectHub(hub)}
                      style={[
                        styles.hubChip,
                        isSelected && styles.hubChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.hubChipPin,
                          isSelected && styles.hubChipPinSelected,
                        ]}
                      >
                        ⚡ {hub.pincode}
                      </Text>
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

            {/* Action CTA */}
            <GoButton
              title="See the menu →"
              size="lg"
              variant="primary"
              onPress={handleConfirmPin}
              style={styles.ctaButton}
            />
          </View>
        </View>

        {/* Landing Footer */}
        <View style={styles.landingFooter}>
          <Text style={styles.footerKicker}>
            ⚡ 14-MIN GUARANTEE · 100% PURE VEG · CASH & UPI AT DOOR
          </Text>
          <Text style={styles.footerSubText}>
            Fresh homestyle food cooked in hyper-local kitchens
          </Text>
        </View>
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
    marginBottom: Spacing.lg,
  },
  logoImage: {
    width: 220,
    height: 48,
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
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    marginVertical: Spacing.md,
  },
  perforationRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: Palette.parchment,
    height: 10,
    overflow: "hidden",
  },
  perforationTooth: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Palette.cream,
    marginTop: -6,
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
    marginBottom: 6,
  },
  pinInput: {
    ...Typography.price,
    backgroundColor: Palette.parchment,
    borderRadius: Radius.md,
    height: 56,
    paddingHorizontal: Spacing.md,
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: 6,
    color: Palette.ink,
    borderWidth: 1.5,
    borderColor: "rgba(38, 53, 40, 0.15)",
    textAlign: "center",
  },
  pinInputError: {
    borderColor: "#DC2626",
    backgroundColor: "#FEF2F2",
  },
  pinInputSuccess: {
    borderColor: Palette.deepGreen,
    backgroundColor: "#F0F5ED",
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
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    marginBottom: Spacing.sm,
  },
  servicedHubIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  servicedHubDetails: {
    flex: 1,
  },
  servicedHubTitle: {
    ...Typography.bodyMedium,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 13,
  },
  servicedHubSub: {
    ...Typography.caption,
    color: "#166534",
    fontSize: 11,
  },
  outOfAreaCard: {
    backgroundColor: "#FEF2F2",
    borderRadius: Radius.md,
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
    marginVertical: Spacing.md,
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
    borderRadius: Radius.md,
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
