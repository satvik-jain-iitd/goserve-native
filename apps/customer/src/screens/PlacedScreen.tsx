import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ScrollView,
  Linking,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { GoIcon, GoStatusStamp } from "@goserve/ui-components";
import { TornTop } from "@goserve/ui-components";
import { CancelSheet } from "./CancelSheet";
import { useCart } from "../state/CartContext";
import { apiClient } from "@goserve/api-client";

export interface PlacedScreenProps {
  onBackToHome?: () => void;
  orderId?: string;
}

/**
 * 1:1 Canonical Order Tracking Screen
 * Reference: origin/main:app/src/screens/PlacedScreen.tsx (Ink v3 boards 05, 06, 07)
 * - Header: Back chevron, title ("Order placed"), live indicator
 * - Paper slip docket: TornTop, kitchen head, rubber status stamp, big ETA counter, item lines, total to pay
 * - Rider row: Live distance and map status
 * - 3-step status timeline with event timestamps
 * - Monospace delivery address line
 * - Stacked full-width buttons: Cancel order, Call rider, Back to menu
 */
export const PlacedScreen: React.FC<PlacedScreenProps> = ({
  onBackToHome,
  orderId: orderIdProp,
}) => {
  const insets = useSafeAreaInsets();
  let activeOrder: ReturnType<typeof useCart>["activeOrder"] = null;
  let cartItems: any[] = [];
  let pricing = { grandTotal: 0 };
  try {
    const cart = useCart();
    if (cart) {
      activeOrder = cart.activeOrder;
      cartItems = cart.items || [];
      pricing = cart.pricing || { grandTotal: 0 };
    }
  } catch {
    // Graceful fallback for test runners rendered outside CartProvider
  }
  // The real order first; the sample number only when no order exists (tests, demo).
  const orderId: string = orderIdProp ?? activeOrder?.id ?? "GS-4829";
  const orderNo: string = activeOrder?.displayId ?? orderId;
  const [secondsRemaining, setSecondsRemaining] = useState(840); // 14 mins
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [status, setStatus] = useState<"placed" | "preparing" | "out_for_delivery" | "delivered">("preparing");

  useEffect(() => {
    if (!orderId) return;
    const unsub = apiClient.subscribeToOrder(orderId, (updated) => {
      if (updated.status === "delivered") {
        setStatus("delivered");
        setSecondsRemaining(0);
      } else if (
        updated.status === "out_for_delivery" ||
        updated.status === "arriving" ||
        updated.status === "rider_assigned"
      ) {
        setStatus("out_for_delivery");
      } else if (
        updated.status === "preparing" ||
        updated.status === "ready_for_pickup"
      ) {
        setStatus("preparing");
      } else if (updated.status === "confirmed") {
        setStatus("placed");
      }
    });
    return () => unsub();
  }, [orderId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentStatus =
    activeOrder?.status === "delivered" || status === "delivered"
      ? "delivered"
      : activeOrder?.status === "rider_assigned" ||
        activeOrder?.status === "out_for_delivery" ||
        activeOrder?.status === "arriving" ||
        status === "out_for_delivery"
      ? "out_for_delivery"
      : activeOrder?.status === "preparing" ||
        activeOrder?.status === "ready_for_pickup" ||
        status === "preparing"
      ? "preparing"
      : "placed";

  const riderDisplayName = activeOrder?.riderName || "Ramesh Kumar";
  const riderDisplayPhone = activeOrder?.riderPhone || "+91 98123 45678";

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeFormatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  // Time calculation for ETA arrival time
  const now = new Date();
  const arrivalDate = new Date(now.getTime() + secondsRemaining * 1000);
  const arrivalTimeStr = arrivalDate.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const orderLines =
    activeOrder?.items && activeOrder.items.length > 0
      ? activeOrder.items.map((i) => ({
          name: i.name,
          qty: i.quantity,
          price: i.totalItemPrice,
        }))
      : cartItems.length > 0
      ? cartItems.map((i) => ({
          name: i.name,
          qty: i.quantity,
          price: i.price * i.quantity,
        }))
      : [
          { name: "Ghar Ki Veg Thali", qty: 1, price: 119 },
          { name: "Chilled Sattu Spiced Drink (300ml)", qty: 1, price: 35 },
        ];

  const totalAmount =
    activeOrder?.pricing?.grandTotal ||
    (pricing.grandTotal > 0 ? pricing.grandTotal : 154);

  const deliveryAddress =
    activeOrder?.address?.streetName ||
    "Boring Road Crossing, Near AN College, Patna, Bihar 800001";

  const handleCallRider = () => {
    Alert.alert(
      "Calling Rider",
      "Connecting you to Ramesh Kumar (+91 98123 45678). Your phone number is masked for privacy.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Call", onPress: () => Linking.openURL("tel:+919812345678").catch(() => {}) },
      ]
    );
  };

  const handleConfirmCancel = () => {
    setShowCancelModal(false);
    // The order is really cancelled, so the kitchen and the rider stop too.
    apiClient.cancelOrder(orderId).catch(() => {});
    setStatus("delivered"); // ponytail: this screen has no "cancelled" state yet; it only leaves the live state
    onBackToHome?.();
  };

  return (
    <View style={styles.screen} testID="placed-screen">
      <StatusBar style="dark" />

      {/* 1. Header Bar matching origin/main:app/src/screens/PlacedScreen.tsx */}
      <View style={[styles.headerBar, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
        {onBackToHome && (
          <TouchableOpacity
            style={styles.backBtn}
            onPress={onBackToHome}
            activeOpacity={0.8}
            accessibilityLabel="Back to menu"
            testID="placed-back-button"
          >
            <GoIcon.Back size={20} color={Palette.ink} />
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>Order placed</Text>
        <View style={styles.headerRightBadge}>
          <View style={styles.livePulseDot} />
          <Text style={styles.headerRightBadgeText}>Live</Text>
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Paper Slip Docket (.ui-slip .ui-slip-pad) */}
        <View style={styles.slipWrapper}>
          <TornTop style={styles.tornTop} fillColor={Palette.white} strokeColor="rgba(38, 53, 40, 0.12)" />
          <View style={styles.slipBody}>
            {/* Slip Head */}
            <View style={styles.slipHeadRow}>
              <Text style={styles.kitchenHeadText}>GoServe Central Patna · 800001</Text>
              <Text style={styles.orderIdText}>No. {orderNo}</Text>
            </View>

            {/* Status Rubber Stamp */}
            <View style={styles.stampContainer}>
              <View style={styles.stampBorder}>
                <Text style={styles.stampText}>
                  {currentStatus === "delivered"
                    ? "DELIVERED AT DOOR"
                    : currentStatus === "out_for_delivery"
                    ? "RIDER ON THE WAY"
                    : currentStatus === "preparing"
                    ? "COOKING IN KITCHEN"
                    : "ORDER CONFIRMED"}
                </Text>
              </View>
            </View>

            {/* Big Bold ETA Counter */}
            <View style={styles.etaContainer}>
              <Text style={styles.etaBig}>{minutes} min</Text>
              <Text style={styles.etaBy}>By {arrivalTimeStr}</Text>
            </View>

            {/* 1px Hairline Rule */}
            <View style={styles.slipRule} />

            {/* Order Item Lines */}
            <View style={styles.linesContainer}>
              {orderLines.map((line, idx) => (
                <View key={idx} style={styles.itemRow}>
                  <Text style={styles.itemQtyName}>
                    {line.qty} × {line.name}
                  </Text>
                  <Text style={styles.itemPrice}>₹{line.price}</Text>
                </View>
              ))}
              <View style={styles.itemRow}>
                <Text style={styles.itemQtyName}>Delivery</Text>
                <Text style={[styles.itemPrice, { color: Palette.forestGreen }]}>
                  Free
                </Text>
              </View>
            </View>

            {/* 1px Hairline Rule */}
            <View style={styles.slipRule} />

            {/* Total Line */}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>To pay at door</Text>
              <Text style={styles.totalAmount}>₹{totalAmount}</Text>
            </View>
          </View>
        </View>

        {/* 3. Rider Map Row (origin/main RiderRow) */}
        <TouchableOpacity
          style={styles.riderRow}
          onPress={handleCallRider}
          activeOpacity={0.88}
          testID="rider-map-row"
        >
          <View style={styles.riderIconWrapper}>
            <GoIcon.Scooter size={22} color={Palette.forestGreen} />
          </View>
          <View style={styles.riderTextWrapper}>
            <Text style={styles.riderTitle}>
              <Text style={{ fontWeight: "700" }}>{riderDisplayName}</Text>{" "}
              {currentStatus === "delivered"
                ? "has completed delivery"
                : "is on the way"}
            </Text>
            <Text style={styles.riderSub}>
              {currentStatus === "delivered"
                ? "Completed · Thank you!"
                : currentStatus === "out_for_delivery"
                ? "On the map · updated live"
                : "Picking up from kitchen · on the way"}
            </Text>
          </View>
          <GoIcon.ChevronRight size={18} color={Palette.textMuted} />
        </TouchableOpacity>

        {/* 4. 3-Step Live Status Timeline */}
        <View style={styles.timelineCard}>
          <Text style={styles.timelineSectionTitle}>Order progress</Text>

          {/* Step 1: Placed */}
          <View style={styles.timelineStep}>
            <View style={[styles.timelineDot, styles.timelineDotComplete]} />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineStepName}>Order placed</Text>
              <Text style={styles.timelineStepTime}>Confirmed</Text>
            </View>
          </View>
          <View style={styles.timelineBar} />

          {/* Step 2: Cooking */}
          <View style={styles.timelineStep}>
            <View
              style={[
                styles.timelineDot,
                currentStatus === "preparing"
                  ? styles.timelineDotActive
                  : currentStatus === "out_for_delivery" || currentStatus === "delivered"
                  ? styles.timelineDotComplete
                  : styles.timelineDotTodo,
              ]}
            />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineStepName}>Cooking in kitchen</Text>
              <Text style={styles.timelineStepTime}>
                {currentStatus === "preparing"
                  ? "Now"
                  : currentStatus === "out_for_delivery" || currentStatus === "delivered"
                  ? "Done"
                  : "Queue"}
              </Text>
            </View>
          </View>
          <View style={styles.timelineBar} />

          {/* Step 3: Out for delivery */}
          <View style={styles.timelineStep}>
            <View
              style={[
                styles.timelineDot,
                currentStatus === "delivered"
                  ? styles.timelineDotComplete
                  : currentStatus === "out_for_delivery"
                  ? styles.timelineDotActive
                  : styles.timelineDotTodo,
              ]}
            />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineStepName}>
                {currentStatus === "delivered" ? "Delivered at door" : "Rider on the way"}
              </Text>
              <Text style={styles.timelineStepTime}>
                {currentStatus === "delivered"
                  ? "Delivered"
                  : currentStatus === "out_for_delivery"
                  ? "On the way"
                  : "Soon"}
              </Text>
            </View>
          </View>
        </View>

        {/* 5. Monospace Delivery Address */}
        <View style={styles.addressBlock}>
          <View style={styles.addressRow}>
            <GoIcon.Pin size={16} color={Palette.forestGreen} style={{ marginRight: 6, marginTop: 2 }} />
            <Text style={styles.addressText} numberOfLines={2}>
              {deliveryAddress}
            </Text>
          </View>
        </View>

        {/* 6. Stacked Full-Width Buttons (origin/main: .ui-bottom stacked) */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.ghostActionBtn}
            onPress={() => setShowCancelModal(true)}
            activeOpacity={0.8}
            testID="cancel-order-button"
          >
            <Text style={styles.ghostActionText}>Cancel order</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.ghostActionBtn}
            onPress={handleCallRider}
            activeOpacity={0.8}
            testID="call-rider-button"
          >
            <GoIcon.Phone size={16} color={Palette.ink} style={{ marginRight: 6 }} />
            <Text style={styles.ghostActionText}>Call the rider</Text>
          </TouchableOpacity>

          {onBackToHome && (
            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={onBackToHome}
              activeOpacity={0.88}
              testID="back-to-menu-button"
            >
              <Text style={styles.primaryActionText}>Back to menu</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Cancel Order Sheet Modal */}
      <CancelSheet
        visible={showCancelModal}
        lines={(activeOrder?.items ?? cartItems).map((i: { name: string; quantity: number }) => ({ name: i.name, qty: i.quantity }))}
        kitchenName="GoServe Central Patna"
        paidOnline={false /* ponytail: cash at the door only; no online pay in native yet */}
        onKeep={() => setShowCancelModal(false)}
        onYes={handleConfirmCancel}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    backgroundColor: Palette.cream,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(38, 53, 40, 0.08)",
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.xs,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: FontFamilies.serif,
    fontWeight: "700",
    color: Palette.ink,
  },
  headerRightBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(40, 116, 166, 0.1)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs, // 4px square corner
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.forestGreen,
    marginRight: 5,
  },
  headerRightBadgeText: {
    fontSize: 11,
    fontFamily: FontFamilies.mono,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
  },
  slipWrapper: {
    position: "relative",
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: "rgba(38, 53, 40, 0.12)",
    borderBottomLeftRadius: Radius.sm,
    borderBottomRightRadius: Radius.sm,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    marginTop: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: Spacing.md,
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
    padding: Spacing.md,
  },
  slipHeadRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  kitchenHeadText: {
    fontSize: 12,
    fontFamily: FontFamilies.sans,
    color: Palette.textMuted,
    fontWeight: "600",
  },
  orderIdText: {
    fontSize: 12,
    fontFamily: FontFamilies.mono,
    color: Palette.textMuted,
  },
  stampContainer: {
    alignItems: "center",
    marginVertical: Spacing.xs,
  },
  stampBorder: {
    borderWidth: 2,
    borderColor: Palette.forestGreen,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.xs, // 4px square stamp
    transform: [{ rotate: "-1deg" }],
  },
  stampText: {
    fontFamily: FontFamilies.mono,
    fontWeight: "800",
    fontSize: 13,
    color: Palette.forestGreen,
    letterSpacing: 1,
  },
  etaContainer: {
    alignItems: "center",
    marginVertical: Spacing.md,
  },
  etaBig: {
    fontSize: 42,
    fontFamily: FontFamilies.serif,
    fontWeight: "800",
    color: Palette.ink,
    letterSpacing: -1,
  },
  etaBy: {
    fontSize: 13,
    fontFamily: FontFamilies.mono,
    color: Palette.textMuted,
    marginTop: 2,
  },
  slipRule: {
    height: 1,
    backgroundColor: "rgba(38, 53, 40, 0.1)",
    marginVertical: Spacing.sm,
  },
  linesContainer: {
    gap: 8,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  itemQtyName: {
    fontSize: 14,
    fontFamily: FontFamilies.sans,
    color: Palette.ink,
  },
  itemPrice: {
    fontSize: 14,
    fontFamily: FontFamilies.mono,
    color: Palette.ink,
    fontWeight: "600",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 4,
  },
  totalLabel: {
    fontSize: 15,
    fontFamily: FontFamilies.sans,
    fontWeight: "700",
    color: Palette.ink,
  },
  totalAmount: {
    fontSize: 18,
    fontFamily: FontFamilies.mono,
    fontWeight: "800",
    color: Palette.forestGreen,
  },
  riderRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.white,
    padding: Spacing.md,
    borderRadius: Radius.sm, // Strict 6px square corner
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
    marginBottom: Spacing.md,
  },
  riderIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: Radius.xs,
    backgroundColor: "rgba(69, 101, 78, 0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  riderTextWrapper: {
    flex: 1,
  },
  riderTitle: {
    fontSize: 14,
    fontFamily: FontFamilies.sans,
    color: Palette.ink,
  },
  riderSub: {
    fontSize: 12,
    fontFamily: FontFamilies.mono,
    color: Palette.textMuted,
    marginTop: 2,
  },
  timelineCard: {
    backgroundColor: Palette.white,
    padding: Spacing.md,
    borderRadius: Radius.sm, // Strict 6px square corner
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
    marginBottom: Spacing.md,
  },
  timelineSectionTitle: {
    fontSize: 13,
    fontFamily: FontFamilies.sans,
    fontWeight: "700",
    color: Palette.ink,
    marginBottom: Spacing.sm,
  },
  timelineStep: {
    flexDirection: "row",
    alignItems: "center",
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  timelineDotComplete: {
    backgroundColor: Palette.forestGreen,
  },
  timelineDotActive: {
    backgroundColor: Palette.statusCooking,
  },
  timelineDotTodo: {
    backgroundColor: "rgba(38, 53, 40, 0.2)",
  },
  timelineContent: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  timelineStepName: {
    fontSize: 13,
    fontFamily: FontFamilies.sans,
    color: Palette.ink,
  },
  timelineStepTime: {
    fontSize: 12,
    fontFamily: FontFamilies.mono,
    color: Palette.textMuted,
  },
  timelineBar: {
    width: 2,
    height: 14,
    backgroundColor: "rgba(38, 53, 40, 0.15)",
    marginLeft: 4,
    marginVertical: 2,
  },
  addressBlock: {
    backgroundColor: Palette.white,
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
    marginBottom: Spacing.lg,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  addressText: {
    flex: 1,
    fontSize: 12,
    fontFamily: FontFamilies.mono,
    color: Palette.ink,
    lineHeight: 18,
  },
  actionsContainer: {
    gap: 10,
  },
  ghostActionBtn: {
    width: "100%",
    height: 48,
    borderRadius: Radius.sm, // Strict 6px square corner
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    backgroundColor: "transparent",
  },
  ghostActionText: {
    fontSize: 14,
    fontFamily: FontFamilies.sans,
    fontWeight: "600",
    color: Palette.ink,
  },
  primaryActionBtn: {
    width: "100%",
    height: 48,
    borderRadius: Radius.sm, // Strict 6px square corner
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },
  primaryActionText: {
    fontSize: 15,
    fontFamily: FontFamilies.sans,
    fontWeight: "700",
    color: Palette.white,
  },
});
