import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { Order, OrderStatus } from "@goserve/domain-models";
import {
  GoLiveTrackingWidget,
  GoPaperSlip,
  GoStatusStamp,
  GoButton,
} from "@goserve/ui-components";
import { useCart } from "../state/CartContext";

export interface ActiveTrackingScreenProps {
  onBackToHome: () => void;
  onOpenSupport: () => void;
}

export const ActiveTrackingScreen: React.FC<ActiveTrackingScreenProps> = ({
  onBackToHome,
  onOpenSupport,
}) => {
  const insets = useSafeAreaInsets();
  const { activeOrder } = useCart();
  const [showSlip, setShowSlip] = useState(false);

  // Fallback demo order if opened directly
  const order: Order = activeOrder || {
    id: "demo-ord-1",
    displayId: "GS-4829",
    customerId: "usr-satvik",
    customerName: "Satvik Jain",
    customerPhone: "+91 98765 43210",
    address: {
      id: "addr-1",
      label: "Home",
      houseNumber: "Flat 302, Royal Residency",
      streetName: "Main Vikas Marg, Laxmi Nagar",
      pincode: "110092",
      city: "East Delhi",
      state: "Delhi",
      location: { latitude: 28.6304, longitude: 77.2777 },
      contactName: "Satvik Jain",
      contactPhone: "+91 98765 43210",
    },
    items: [
      {
        id: "item-1",
        menuItemId: "item-1",
        name: "Classic Rajma Chawal Bowl",
        price: 139,
        quantity: 1,
        isVeg: true,
        totalItemPrice: 139,
      },
      {
        id: "item-6",
        menuItemId: "item-6",
        name: "Hot Gulab Jamun (2 pcs)",
        price: 49,
        quantity: 1,
        isVeg: true,
        totalItemPrice: 49,
      },
    ],
    pricing: {
      itemTotal: 188,
      deliveryFee: 0,
      packagingFee: 15,
      platformFee: 5,
      gstAmount: 9.4,
      tipAmount: 20,
      discountAmount: 50,
      appliedCoupon: "WELCOME50",
      grandTotal: 187,
    },
    status: "out_for_delivery",
    paymentMethod: "upi_intent",
    paymentStatus: "success",
    createdAt: new Date().toISOString(),
    estimatedDeliveryTime: "11 mins",
    riderName: "Ramesh Singh",
    riderPhone: "+91 98123 45678",
  };

  const handleCallRider = () => {
    Alert.alert(
      "Calling Delivery Partner",
      `Connecting you to ${order.riderName || "Ramesh Singh"} (${order.riderPhone || "+91 98123 45678"}). Your number remains masked.`
    );
  };

  return (
    <View style={styles.container}>
      {/* Header with dynamic island clearance */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
        <TouchableOpacity onPress={onBackToHome} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Order #{order.displayId}</Text>
          <Text style={styles.headerSub}>Live ETA 11 Mins</Text>
        </View>
        <TouchableOpacity onPress={onOpenSupport} style={styles.helpBtn}>
          <Text style={styles.helpText}>HELP</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Simulated Route Map Card */}
        <View style={styles.mapContainer}>
          <View style={styles.mapSimulationOverlay}>
            <View style={styles.mapHubPin}>
              <Text style={styles.mapPinEmoji}>🍳</Text>
              <Text style={styles.mapPinLabel}>Kitchen Hub</Text>
            </View>

            <View style={styles.routeDottedLine}>
              <View style={styles.riderPinMoving}>
                <Text style={styles.riderBikeEmoji}>🛵</Text>
              </View>
            </View>

            <View style={styles.mapCustomerPin}>
              <Text style={styles.mapPinEmoji}>📍</Text>
              <Text style={styles.mapPinLabel}>Your Home</Text>
            </View>
          </View>
          <View style={styles.mapFooter}>
            <Text style={styles.mapAddress} numberOfLines={1}>
              {order.address.houseNumber}, {order.address.streetName}
            </Text>
          </View>
        </View>

        {/* Live Tracking Widget & Stage Stepper */}
        <View style={styles.widgetWrapper}>
          <GoLiveTrackingWidget
            status={order.status}
            etaMinutes={11}
            riderName={order.riderName}
            riderPhone={order.riderPhone}
            riderVehicle="Electric Bike DL 5S AB 1234"
            onCallRider={handleCallRider}
          />
        </View>

        {/* Paper Slip Bill Toggle */}
        <View style={styles.billToggleContainer}>
          <TouchableOpacity
            style={styles.toggleBillBtn}
            onPress={() => setShowSlip(!showSlip)}
            activeOpacity={0.8}
          >
            <Text style={styles.toggleBillText}>
              {showSlip ? "▲ Hide Paper Meal Slip" : "▼ View Itemized Paper Slip"}
            </Text>
          </TouchableOpacity>

          {showSlip && (
            <View style={styles.slipWrapper}>
              <GoPaperSlip
                items={order.items}
                pricing={order.pricing}
                orderNumber={`ORDER #${order.displayId}`}
                orderTimestamp="Just now · Paid via UPI"
              />
            </View>
          )}
        </View>

        {/* Back to Home CTA */}
        <View style={styles.actionRow}>
          <GoButton
            title="Return to Menu"
            variant="outline"
            onPress={onBackToHome}
            style={{ width: "100%" }}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  header: {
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
    borderRadius: 18,
    backgroundColor: Palette.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
  },
  backArrow: {
    fontSize: 18,
    color: Palette.ink,
    fontWeight: "700",
  },
  headerTitleCol: {
    alignItems: "center",
  },
  headerTitle: {
    ...Typography.title,
    color: Palette.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  headerSub: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 11,
    marginTop: 2,
  },
  helpBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.15)",
  },
  helpText: {
    ...Typography.caption,
    color: Palette.ink,
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 0.5,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl * 2,
  },
  mapContainer: {
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: Spacing.md,
  },
  mapSimulationOverlay: {
    height: 140,
    backgroundColor: "#F5F8F4",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    position: "relative",
  },
  mapHubPin: {
    alignItems: "center",
  },
  mapCustomerPin: {
    alignItems: "center",
  },
  mapPinEmoji: {
    fontSize: 28,
  },
  mapPinLabel: {
    ...Typography.caption,
    fontSize: 10,
    color: Palette.textMuted,
    fontWeight: "800",
    marginTop: 4,
  },
  routeDottedLine: {
    flex: 1,
    height: 2,
    borderWidth: 1,
    borderColor: Palette.deepGreen,
    borderStyle: "dashed",
    marginHorizontal: Spacing.sm,
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  riderPinMoving: {
    backgroundColor: Palette.white,
    padding: 6,
    borderRadius: 20,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  riderBikeEmoji: {
    fontSize: 18,
  },
  mapFooter: {
    padding: Spacing.sm,
    backgroundColor: Palette.white,
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.05)",
  },
  mapAddress: {
    ...Typography.caption,
    color: Palette.ink,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  widgetWrapper: {
    marginBottom: Spacing.md,
  },
  billToggleContainer: {
    marginVertical: Spacing.sm,
  },
  toggleBillBtn: {
    backgroundColor: Palette.white,
    padding: Spacing.md,
    borderRadius: Radius.md,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
  },
  toggleBillText: {
    ...Typography.bodyMedium,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 13,
  },
  slipWrapper: {
    marginTop: Spacing.sm,
  },
  actionRow: {
    marginTop: Spacing.md,
  },
});
