import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
    Alert.alert("Calling Delivery Partner", `Connecting you to ${order.riderName || "Ramesh Singh"} (${order.riderPhone || "+91 98123 45678"}). Your number remains masked.`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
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
        </View>

        {/* Live Tracking Progress Widget */}
        <GoLiveTrackingWidget
          status={order.status}
          etaMinutes={11}
          riderName={order.riderName}
          style={styles.trackingWidget}
        />

        {/* Delivery Partner Card */}
        <View style={styles.riderCard}>
          <View style={styles.riderAvatar}>
            <Text style={styles.riderAvatarEmoji}>👨‍✈️</Text>
          </View>
          <View style={styles.riderInfoCol}>
            <View style={styles.riderNameRow}>
              <Text style={styles.riderName}>{order.riderName || "Ramesh Singh"}</Text>
              <View style={styles.ratingBadge}>
                <Text style={styles.ratingText}>★ 4.9</Text>
              </View>
            </View>
            <Text style={styles.riderVehicle}>Hero Electric Nyx · DL 5S AB 1234</Text>
          </View>
          <TouchableOpacity onPress={handleCallRider} style={styles.callBtn}>
            <Text style={styles.callBtnIcon}>📞</Text>
          </TouchableOpacity>
        </View>

        {/* Delivery Address Details */}
        <View style={styles.addressCard}>
          <Text style={styles.cardHeaderLabel}>DELIVERING TO</Text>
          <Text style={styles.addressText}>{order.address.streetName}, {order.address.pincode}</Text>
          {order.address.deliveryInstructions ? (
            <Text style={styles.instructionsText}>
              Note: {order.address.deliveryInstructions}
            </Text>
          ) : null}
        </View>

        {/* Toggleable Order Bill Slip */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setShowSlip(!showSlip)}
          style={styles.billToggleBtn}
        >
          <Text style={styles.billToggleText}>
            {showSlip ? "Hide Order Bill Slip ▲" : "View Order Bill Slip ▼"}
          </Text>
        </TouchableOpacity>

        {showSlip && (
          <GoPaperSlip
            items={order.items}
            pricing={order.pricing}
            orderNumber={order.displayId}
            orderTimestamp={new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            style={styles.paperSlip}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Palette.cream,
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  backArrow: {
    fontSize: 22,
    color: Palette.ink,
    fontWeight: "800",
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    ...Typography.titleMedium,
    color: Palette.ink,
    fontSize: 17,
    fontWeight: "800",
  },
  headerSub: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "700",
    fontSize: 11,
  },
  helpBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  helpText: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: "800",
    color: Palette.ink,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  mapContainer: {
    height: 180,
    backgroundColor: "#D9E3D8",
    borderRadius: Radius.lg,
    overflow: "hidden",
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    justifyContent: "center",
    padding: Spacing.md,
  },
  mapSimulationOverlay: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  mapHubPin: {
    alignItems: "center",
  },
  mapCustomerPin: {
    alignItems: "center",
  },
  mapPinEmoji: {
    fontSize: 26,
  },
  mapPinLabel: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "800",
    color: Palette.ink,
    marginTop: 2,
  },
  routeDottedLine: {
    flex: 1,
    height: 4,
    borderWidth: 1.5,
    borderColor: Palette.deepGreen,
    borderStyle: "dashed",
    marginHorizontal: Spacing.sm,
    position: "relative",
    justifyContent: "center",
  },
  riderPinMoving: {
    position: "absolute",
    left: "55%",
    top: -16,
    backgroundColor: Palette.white,
    padding: 4,
    borderRadius: 14,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  riderBikeEmoji: {
    fontSize: 18,
  },
  trackingWidget: {
    marginBottom: Spacing.md,
  },
  riderCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  riderAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.sage,
    alignItems: "center",
    justifyContent: "center",
  },
  riderAvatarEmoji: {
    fontSize: 22,
  },
  riderInfoCol: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  riderNameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  riderName: {
    ...Typography.bodyMedium,
    fontSize: 15,
    fontWeight: "800",
    color: Palette.ink,
  },
  ratingBadge: {
    backgroundColor: Palette.lime,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 6,
  },
  ratingText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "900",
    color: Palette.deepGreen,
  },
  riderVehicle: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    marginTop: 2,
  },
  callBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.deepGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  callBtnIcon: {
    fontSize: 18,
  },
  addressCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  cardHeaderLabel: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  addressText: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontWeight: "700",
    fontSize: 13,
  },
  instructionsText: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    marginTop: 4,
  },
  billToggleBtn: {
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  billToggleText: {
    ...Typography.bodyMedium,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 13,
  },
  paperSlip: {
    marginTop: Spacing.xs,
  },
});
