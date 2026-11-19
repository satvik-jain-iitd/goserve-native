import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient } from "@goserve/api-client";
import { GoEmptyState, GoIcon } from "@goserve/ui-components";
import { useCart } from "../state/CartContext";
import { PaperBillDocket, BillLineItem } from "../components/PaperBillDocket";
import { DeliveryDetailsCard } from "../components/DeliveryDetailsCard";
import {
  DoorPaymentMethod,
  DoorPaymentType,
} from "../components/DoorPaymentMethod";

export interface BillScreenProps {
  onBack: () => void;
  onOrderPlaced: () => void;
  onChangeAddress?: () => void;
  testID?: string;
}

/**
 * BillScreen — Canonical GoServe Bill matching origin/main:app/src/screens/BillScreen.tsx
 * Features the signature torn-top paper slip (.ui-slip), who and where, door payment, and Place order.
 */
export const BillScreen: React.FC<BillScreenProps> = ({
  onBack,
  onOrderPlaced,
  onChangeAddress,
  testID = "bill-screen",
}) => {
  const insets = useSafeAreaInsets();
  const {
    items,
    pricing,
    clearCart,
    address,
    setAddress,
    couponCode,
    setCouponCode,
    setActiveOrder,
  } = useCart();

  const [doorPayment, setDoorPayment] = useState<DoorPaymentType>("upi_door");
  const [kitchenNote, setKitchenNote] = useState<string>("");
  const [typedCoupon, setTypedCoupon] = useState<string>("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const topPadding = Math.max(insets.top, 16) + 8;
  const bottomPadding = Math.max(insets.bottom, 16) + 16;

  const handleApplyCoupon = () => {
    const code = typedCoupon.trim().toUpperCase();
    if (!code) return;
    if (code === "WELCOME50") {
      setCouponCode("WELCOME50");
      setCouponError(null);
      Alert.alert("Coupon Applied!", "You saved ₹50 on this order.");
    } else {
      setCouponError("Invalid coupon code. Try WELCOME50");
    }
  };

  const handlePlaceOrder = async () => {
    try {
      setIsSubmitting(true);

      const createdOrder = await apiClient.createOrder({
        items,
        address: {
          ...address,
          deliveryInstructions: kitchenNote,
        },
        paymentMethod: doorPayment === "cash" ? "cod" : "upi_intent",
        tipAmount: 0,
        couponCode,
      });

      setActiveOrder(createdOrder);
      clearCart();
      setIsSubmitting(false);
      onOrderPlaced();
    } catch (err) {
      console.error("Order creation failed", err);
      setIsSubmitting(false);
      Alert.alert("Order Failed", "Unable to place order. Please try again.");
    }
  };

  if (items.length === 0) {
    return (
      <View style={styles.container} testID={testID}>
        <View style={[styles.header, { paddingTop: topPadding }]}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backBtn}
            accessibilityLabel="Back to menu"
          >
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Your bill</Text>
          <View style={{ width: 40 }} />
        </View>
        <GoEmptyState
          icon={<GoIcon.CurryBowl size={40} color={Palette.forestGreen} />}
          title="Your plate is empty"
          description="Explore our home-style thalis, rajma chawal bowls and ghee rotis."
          actionTitle="Browse Menu"
          onAction={onBack}
        />
      </View>
    );
  }

  const billLines: BillLineItem[] = items.map((i) => ({
    id: i.id,
    name: i.name,
    quantity: i.quantity,
    price: i.price,
    isVeg: i.isVeg,
  }));

  const fullAddress = `${address.houseNumber ? address.houseNumber + ", " : ""}${
    address.streetName || "Near Metro Pillar 42, Vikas Marg, Laxmi Nagar 110092"
  }`;

  return (
    <View style={styles.container} testID={testID}>
      {/* 1. Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Back to menu"
        >
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Your bill</Text>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 2 }}>
            <GoIcon.Lightning size={12} color={Palette.forestGreen} style={{ marginRight: 3 }} />
            <Text style={styles.headerSub}>14 mins</Text>
          </View>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: bottomPadding + 80 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Paper Bill Docket (.ui-slip) with TornTop */}
        <PaperBillDocket
          kitchenName="GoServe Laxmi Nagar Kitchen"
          pin={address.pincode || "110092"}
          items={billLines}
          itemTotal={pricing.itemTotal}
          deliveryFee={pricing.deliveryFee}
          packagingFee={pricing.packagingFee}
          discount={pricing.discountAmount}
          taxAmount={pricing.gstAmount}
          total={pricing.grandTotal}
          onAddMore={onBack}
        />

        {/* 3. Offers / Coupon Section */}
        <View style={styles.couponCard}>
          <Text style={styles.couponLegend}>OFFERS & PROMOS</Text>
          <View style={styles.couponInputRow}>
            <TextInput
              style={styles.couponInput}
              placeholder="Have a code?"
              placeholderTextColor={Palette.muted}
              autoCapitalize="characters"
              value={typedCoupon}
              onChangeText={(text) => {
                setTypedCoupon(text.toUpperCase());
                setCouponError(null);
              }}
            />
            <TouchableOpacity
              onPress={handleApplyCoupon}
              style={styles.applyBtn}
              accessibilityLabel="Apply code"
            >
              <Text style={styles.applyBtnText}>Apply</Text>
            </TouchableOpacity>
          </View>
          {couponError && (
            <Text style={styles.couponErrorText}>{couponError}</Text>
          )}
          {couponCode && (
            <View style={styles.appliedTagRow}>
              <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                <GoIcon.Check size={14} color={Palette.forestGreen} style={{ marginRight: 4 }} />
                <Text style={styles.appliedTagText}>
                  Code <Text style={{ fontWeight: "700" }}>{couponCode}</Text> applied (Saved {formatCurrencyINR(pricing.discountAmount)})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setCouponCode(undefined)}>
                <Text style={styles.removeTagText}>Remove</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 4. Contact Phone, Delivery Address & Kitchen Note */}
        <DeliveryDetailsCard
          phone={address.contactPhone || "9876543210"}
          onUpdatePhone={(phone) => setAddress({ ...address, contactPhone: phone })}
          addressText={fullAddress}
          onChangeAddress={onChangeAddress || onBack}
          note={kitchenNote}
          onChangeNote={setKitchenNote}
        />

        {/* 5. Door Payment Radiogroup */}
        <DoorPaymentMethod
          selectedMethod={doorPayment}
          onSelectMethod={setDoorPayment}
        />
      </ScrollView>

      {/* 6. Sticky Floating Bottom Bar (.ui-sticky.float.bill-foot) */}
      <View style={[styles.bottomBarWrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TouchableOpacity
          onPress={handlePlaceOrder}
          disabled={isSubmitting}
          style={[styles.placeOrderBtn, isSubmitting && styles.placeOrderBtnDisabled]}
          activeOpacity={0.85}
          accessibilityLabel="Place order"
        >
          <Text style={styles.placeOrderLeft}>
            {doorPayment === "upi_door" ? "UPI" : "Cash"} · {formatCurrencyINR(pricing.grandTotal)}
          </Text>
          <Text style={styles.placeOrderRight}>
            {isSubmitting ? "Placing…" : "Place order ›"}
          </Text>
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(38, 53, 40, 0.08)",
    backgroundColor: Palette.cream,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm, // Square with small radius (6px)
    backgroundColor: "rgba(38, 53, 40, 0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  backArrow: {
    fontSize: 20,
    fontWeight: "700",
    color: Palette.deepGreen,
  },
  headerTitleCol: {
    alignItems: "center",
  },
  headerTitle: {
    ...Typography.title,
    fontSize: 18,
    fontWeight: "800",
    color: Palette.ink,
  },
  headerSub: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 12,
    fontWeight: "600",
    color: Palette.deepGreen,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  couponCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.sm, // Square with small radius (6px)
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.12)",
    padding: 16,
    marginTop: 10,
  },
  couponLegend: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 11,
    fontWeight: "700",
    color: Palette.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  couponInputRow: {
    flexDirection: "row",
    gap: 8,
  },
  couponInput: {
    flex: 1,
    height: 42,
    backgroundColor: Palette.cream,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.18)",
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 14,
    color: Palette.ink,
  },
  applyBtn: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: Palette.deepGreen,
    borderRadius: Radius.sm,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  applyBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: Palette.deepGreen,
  },
  couponErrorText: {
    fontSize: 12,
    color: Palette.error,
    marginTop: 4,
  },
  appliedTagRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.08)",
  },
  appliedTagText: {
    fontSize: 12,
    color: Palette.primary,
  },
  removeTagText: {
    fontSize: 12,
    fontWeight: "700",
    color: Palette.error,
  },
  bottomBarWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Palette.surface,
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.1)",
    paddingHorizontal: 16,
    paddingTop: 10,
    ...Platform.select({
      web: {
        boxShadow: "0 -4px 16px rgba(0, 0, 0, 0.06)",
      },
      default: {
        shadowColor: Palette.black,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 6,
      },
    }),
  },
  placeOrderBtn: {
    backgroundColor: Palette.deepGreen,
    borderRadius: Radius.sm, // Owner rule: square-shaped with small radius (6px), no circular pill
    height: 52,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  placeOrderBtnDisabled: {
    opacity: 0.6,
  },
  placeOrderLeft: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 15,
    fontWeight: "700",
    color: Palette.cream,
  },
  placeOrderRight: {
    ...Typography.headline,
    fontSize: 15,
    fontWeight: "700",
    color: Palette.cream,
  },
});
