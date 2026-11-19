import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { RiderProfile, BroadcastOffer, ActiveDeliveryTrip } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient, realtimeBus } from "@goserve/api-client";
import { GoButton, GoEmptyState, GoIcon } from "@goserve/ui-components";
import { BroadcastOfferModal } from "../components/BroadcastOfferModal";
import { SlideToDeliver } from "../components/SlideToDeliver";

export const RiderHomeScreen: React.FC = () => {
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [activeTrip, setActiveTrip] = useState<ActiveDeliveryTrip | null>(null);
  const [incomingOffer, setIncomingOffer] = useState<BroadcastOffer | null>(null);
  const [tripStep, setTripStep] = useState<"navigate_hub" | "pickup" | "transit_drop" | "deliver">("navigate_hub");

  useEffect(() => {
    loadProfile();

    // Listen for broadcast delivery offers
    const unsub = realtimeBus.subscribe<BroadcastOffer>("rider:broadcast", (offer) => {
      setIncomingOffer(offer);
    });

    return () => unsub();
  }, []);

  const loadProfile = async () => {
    const p = await apiClient.getRiderProfile();
    setProfile(p);
  };

  const handleToggleDuty = async (val: boolean) => {
    const newStatus = val ? "online" : "offline";
    const updated = await apiClient.setRiderDuty(newStatus);
    setProfile(updated);
  };

  const handleAcceptOffer = (offer: BroadcastOffer) => {
    setIncomingOffer(null);
    const trip: ActiveDeliveryTrip = {
      tripId: offer.tripId,
      orderId: offer.orderId,
      displayId: offer.displayId,
      status: "rider_assigned",
      pickupHubLocation: offer.hubLocation,
      deliveryCustomerLocation: offer.customerLocation,
      customerName: offer.customerName,
      customerPhone: "+91 98765 43210",
      customerAddress: offer.customerAddress,
      deliveryInstructions: "Ring bell twice, leave with guard if not answering.",
      isCod: false,
      collectAmount: 0,
      assignedAt: new Date().toISOString(),
    };
    setActiveTrip(trip);
    setTripStep("navigate_hub");
    apiClient.updateTripStatus(offer.orderId, "out_for_delivery");
  };

  const handleSimulateBroadcast = () => {
    realtimeBus.publish("rider:broadcast", {
      tripId: `trip-${Date.now()}`,
      orderId: "ord-test-live",
      displayId: "GS-7721",
      hubName: "GoServe Dark Kitchen Hub #1",
      hubAddress: "Plot 12, Main Vikas Marg, Laxmi Nagar",
      hubLocation: { latitude: 28.6304, longitude: 77.2777 },
      customerName: "Satvik Jain",
      customerAddress: "Flat 302, Royal Residency, Laxmi Nagar",
      customerLocation: { latitude: 28.6312, longitude: 77.2785 },
      pickupDistanceKm: 0.6,
      deliveryDistanceKm: 1.2,
      estimatedEarnings: 45,
      itemCount: 2,
      expiresInSeconds: 15,
    });
  };

  const handleCompleteDelivery = async () => {
    if (!activeTrip) return;
    await apiClient.updateTripStatus(activeTrip.orderId, "delivered");
    Alert.alert("Trip Completed", "Earned ₹45.00 for this delivery.");
    setActiveTrip(null);
    loadProfile();
  };

  const isOnline = profile?.dutyStatus === "online";

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Top HUD Bar */}
      <View style={styles.topBar}>
        <View style={styles.riderAvatarRow}>
          <View style={styles.avatarCircle}>
            <GoIcon.Scooter size={22} color={Palette.forestGreen} />
          </View>
          <View style={styles.riderDetails}>
            <Text style={styles.riderName}>{profile?.name || "Ramesh Singh"}</Text>
            <Text style={styles.vehicleTag}>{profile?.vehicleNumber || "Hero Electric · DL 5S AB 1234"}</Text>
          </View>
        </View>

        {/* Duty Switch */}
        <View style={styles.dutySwitchContainer}>
          <Text style={[styles.dutyStatusText, isOnline ? styles.textOnline : styles.textOffline]}>
            {isOnline ? "ON DUTY" : "OFF DUTY"}
          </Text>
          <Switch
            value={isOnline}
            onValueChange={handleToggleDuty}
            trackColor={{ false: Palette.muted, true: Palette.deepGreen }}
            thumbColor={Palette.white}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Earnings & Cash HUD Cards */}
        <View style={styles.hudRow}>
          <View style={styles.hudCard}>
            <Text style={styles.hudLabel}>TODAY'S EARNINGS</Text>
            <Text style={styles.hudPrice}>{formatCurrencyINR(profile?.totalEarningsToday || 840)}</Text>
            <Text style={styles.hudSub}>{profile?.completedTripsToday || 14} trips completed</Text>
          </View>

          <View style={styles.hudCard}>
            <Text style={styles.hudLabel}>CASH IN HAND</Text>
            <Text style={styles.hudCash}>{formatCurrencyINR(profile?.cashInHand || 450)}</Text>
            <Text style={styles.hudSub}>Limit ₹2,500</Text>
          </View>
        </View>

        {/* Active Trip Workflow */}
        {activeTrip ? (
          <View style={styles.activeTripCard}>
            <View style={styles.tripCardHeader}>
              <View>
                <Text style={styles.tripOrderTitle}>Order #{activeTrip.displayId}</Text>
                <Text style={styles.tripCustomerName}>{activeTrip.customerName}</Text>
              </View>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>
                  {tripStep === "navigate_hub" && "STEP 1: PICKUP"}
                  {tripStep === "transit_drop" && "STEP 2: DELIVER"}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {tripStep === "navigate_hub" && (
              <View style={styles.stepSection}>
                <Text style={styles.stepInstructionHeader}>1. Drive to Kitchen Hub</Text>
                <Text style={styles.stepAddressText}>GoServe Dark Kitchen Hub #1, Main Vikas Marg</Text>
                <GoButton
                  title="Confirm Pickup at Kitchen"
                  onPress={() => setTripStep("transit_drop")}
                  variant="primary"
                  size="lg"
                  style={styles.stepActionBtn}
                />
              </View>
            )}

            {tripStep === "transit_drop" && (
              <View style={styles.stepSection}>
                <Text style={styles.stepInstructionHeader}>2. Deliver to Customer</Text>
                <Text style={styles.stepAddressText}>{activeTrip.customerAddress}</Text>
                {activeTrip.deliveryInstructions ? (
                  <Text style={styles.instructionsText}>
                    Note: {activeTrip.deliveryInstructions}
                  </Text>
                ) : null}

                <TouchableOpacity
                  onPress={() => Alert.alert("Calling Customer", `Connecting you to ${activeTrip.customerName} (${activeTrip.customerPhone})`)}
                  style={styles.callCustomerBtn}
                >
                  <GoIcon.Phone size={15} color={Palette.forestGreen} />
                  <Text style={styles.callCustomerText}>Call Customer</Text>
                </TouchableOpacity>

                <View style={styles.sliderWrapper}>
                  <SlideToDeliver onConfirm={handleCompleteDelivery} />
                </View>
              </View>
            )}
          </View>
        ) : (
          <View>
            <GoEmptyState
              icon={<GoIcon.Scooter size={36} color={Palette.forestGreen} />}
              title={isOnline ? "Waiting for nearby orders" : "You are currently offline"}
              description={
                isOnline
                  ? "Orders assigned by the Laxmi Nagar Hub engine will pop up here with 15s acceptance timers."
                  : "Switch to ON DUTY above to start receiving deliveries in the 2.5km polygon."
              }
            />

            {/* Manual test button for simulation */}
            <View style={styles.testBroadcastWrapper}>
              <GoButton
                title="Simulate Incoming Trip Offer"
                onPress={handleSimulateBroadcast}
                variant="outline"
                size="md"
              />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Broadcast Offer Modal */}
      <BroadcastOfferModal
        offer={incomingOffer}
        onAccept={handleAcceptOffer}
        onReject={() => setIncomingOffer(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Palette.cream,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  riderAvatarRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Palette.deepGreen,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  avatarEmoji: {
    fontSize: 20,
  },
  riderDetails: {
    flexDirection: "column",
  },
  riderName: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 15,
    fontWeight: "900",
  },
  vehicleTag: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    marginTop: 1,
  },
  dutySwitchContainer: {
    alignItems: "flex-end",
  },
  dutyStatusText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  textOnline: {
    color: Palette.deepGreen,
  },
  textOffline: {
    color: Palette.muted,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  hudRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: Spacing.md,
  },
  hudCard: {
    flex: 1,
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  hudLabel: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  hudPrice: {
    ...Typography.price,
    color: Palette.deepGreen,
    fontSize: 22,
    fontWeight: "900",
    marginVertical: 2,
  },
  hudCash: {
    ...Typography.price,
    color: Palette.ink,
    fontSize: 22,
    fontWeight: "900",
    marginVertical: 2,
  },
  hudSub: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
  },
  activeTripCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  tripCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tripOrderTitle: {
    ...Typography.price,
    fontSize: 16,
    fontWeight: "800",
    color: Palette.ink,
  },
  tripCustomerName: {
    ...Typography.bodyMedium,
    color: Palette.deepGreen,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 1,
  },
  stepBadge: {
    backgroundColor: Palette.sage,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  stepBadgeText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontSize: 10,
    fontWeight: "900",
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
    marginVertical: Spacing.sm,
  },
  stepSection: {
    gap: 10,
  },
  stepInstructionHeader: {
    ...Typography.titleMedium,
    color: Palette.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  stepAddressText: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 14,
    lineHeight: 18,
  },
  instructionsText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    backgroundColor: Palette.parchment,
    padding: Spacing.xs,
    borderRadius: Radius.sm,
    fontSize: 11,
  },
  callCustomerBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Palette.parchment,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  callCustomerText: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontWeight: "800",
    fontSize: 13,
  },
  stepActionBtn: {
    width: "100%",
  },
  sliderWrapper: {
    marginTop: Spacing.xs,
  },
  testBroadcastWrapper: {
    alignItems: "center",
    marginTop: Spacing.sm,
  },
});
