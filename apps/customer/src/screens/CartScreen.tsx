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
import { PaymentMethod } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient } from "@goserve/api-client";
import { GoButton, GoPaperSlip, GoEmptyState, GoIcon } from "@goserve/ui-components";
import { useCart } from "../state/CartContext";
import { PaymentFailureModal } from "./PaymentFailureModal";

export interface CartScreenProps {
  onBack: () => void;
  onOrderPlaced: () => void;
}

export const CartScreen: React.FC<CartScreenProps> = ({ onBack, onOrderPlaced }) => {
  const insets = useSafeAreaInsets();
  const {
    items,
    pricing,
    clearCart,
    address,
    tipAmount,
    setTipAmount,
    couponCode,
    setCouponCode,
    setActiveOrder,
  } = useCart();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi_intent");
  const [deliveryInstruction, setDeliveryInstruction] = useState<string>("Ring bell twice");
  const [couponInput, setCouponInput] = useState<string>(couponCode || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFailureModal, setShowFailureModal] = useState(false);

  const handleApplyCoupon = () => {
    if (couponInput.trim().toUpperCase() === "WELCOME50") {
      setCouponCode("WELCOME50");
      Alert.alert("Coupon Applied!", "You saved ₹50 on this order.");
    } else {
      Alert.alert("Invalid Coupon", "Try code WELCOME50 for ₹50 off your first home meal.");
    }
  };

  const handlePlaceOrder = async (isRetry = false) => {
    try {
      setIsSubmitting(true);
      setShowFailureModal(false);

      // Simulate network interaction
      await new Promise((res) => setTimeout(res, 800));

      // Test payment failure trigger (e.g. if card is chosen and not retry)
      if (paymentMethod === "card" && !isRetry) {
        setShowFailureModal(true);
        setIsSubmitting(false);
        return;
      }

      const createdOrder = await apiClient.createOrder({
        items,
        address: {
          ...address,
          deliveryInstructions: deliveryInstruction,
        },
        paymentMethod,
        tipAmount,
        couponCode,
      });

      setActiveOrder(createdOrder);
      clearCart();
      setIsSubmitting(false);
      onOrderPlaced();
    } catch (err) {
      console.error("Order creation failed", err);
      setIsSubmitting(false);
      setShowFailureModal(true);
    }
  };

  const topPadding = Math.max(insets.top, 16) + 8;
  const bottomPadding = Math.max(insets.bottom, 16) + 8;

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: topPadding }]}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Your Cart</Text>
          <View style={{ width: 36 }} />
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

  return (
    <View style={styles.container}>
      {/* Header with dynamic island safe clearance */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Order Checkout</Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 2 }}>
            <GoIcon.Lightning size={12} color={Palette.forestGreen} style={{ marginRight: 3 }} />
            <Text style={styles.headerSub}>14 Mins Delivery</Text>
          </View>
        </View>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Delivery Address Card */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>DELIVERING TO</Text>
            <Text style={styles.addressTag}>{address.label.toUpperCase()}</Text>
          </View>
          <Text style={styles.addressName}>{address.contactName} · {address.contactPhone}</Text>
          <Text style={styles.addressDetails}>
            {address.houseNumber}, {address.streetName}, {address.pincode}
          </Text>

          {/* Delivery Instructions Pills */}
          <View style={styles.instructionsRow}>
            {["Ring bell twice", "Leave at door", "Call on arrival"].map((inst) => {
              const isSelected = deliveryInstruction === inst;
              return (
                <TouchableOpacity
                  key={inst}
                  onPress={() => setDeliveryInstruction(inst)}
                  style={[styles.instPill, isSelected && styles.instPillSelected]}
                >
                  <Text style={[styles.instText, isSelected && styles.instTextSelected]}>
                    {inst}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Tip Rider Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>RIDER APPRECIATION TIP</Text>
          <Text style={styles.tipSubtext}>100% of this tip goes to your delivery partner</Text>
          <View style={styles.tipRow}>
            {[0, 20, 30, 50].map((amt) => {
              const isSelected = tipAmount === amt;
              return (
                <TouchableOpacity
                  key={amt}
                  onPress={() => setTipAmount(amt)}
                  style={[styles.tipPill, isSelected && styles.tipPillSelected]}
                >
                  <Text style={[styles.tipText, isSelected && styles.tipTextSelected]}>
                    {amt === 0 ? "No Tip" : `₹${amt}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Promo Coupon Code Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>OFFERS & PROMO CODES</Text>
          <View style={styles.couponInputRow}>
            <TextInput
              style={styles.couponInput}
              value={couponInput}
              onChangeText={setCouponInput}
              placeholder="Enter coupon (e.g. WELCOME50)"
              autoCapitalize="characters"
              placeholderTextColor={Palette.textMuted}
            />
            <TouchableOpacity onPress={handleApplyCoupon} style={styles.applyCouponBtn}>
              <Text style={styles.applyCouponText}>APPLY</Text>
            </TouchableOpacity>
          </View>
          {couponCode && (
            <View style={styles.appliedBanner}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <GoIcon.Check size={14} color={Palette.forestGreen} style={{ marginRight: 4 }} />
                <Text style={styles.appliedText}>WELCOME50 applied: ₹50 discount</Text>
              </View>
            </View>
          )}
        </View>

        {/* Signature Torn-Top Paper Bill Slip */}
        <View style={styles.slipWrapper}>
          <GoPaperSlip
            items={items}
            pricing={pricing}
            orderNumber="NEW ORDER DRAFT"
            orderTimestamp="Ready for payment"
          />
        </View>

        {/* Payment Method Selector */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>PAYMENT METHOD</Text>
          {[
            { id: "upi_intent", label: "Google Pay / PhonePe / UPI", badge: "Fastest" },
            { id: "cod", label: "Cash on Delivery", badge: "Pay at Door" },
            { id: "card", label: "Credit / Debit Card", badge: "Simulate Drop" },
          ].map((pm) => {
            const isSelected = paymentMethod === pm.id;
            return (
              <TouchableOpacity
                key={pm.id}
                onPress={() => setPaymentMethod(pm.id as PaymentMethod)}
                style={[styles.paymentRow, isSelected && styles.paymentRowSelected]}
              >
                <View style={styles.paymentLeft}>
                  <Text style={[styles.paymentLabel, isSelected && styles.paymentLabelSelected]}>
                    {pm.label}
                  </Text>
                  {pm.badge && <Text style={styles.paymentBadge}>{pm.badge}</Text>}
                </View>
                <View style={styles.radioOuter}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Sticky Bottom Checkout Bar */}
      <View style={[styles.bottomBar, { paddingBottom: bottomPadding }]}>
        <View style={styles.bottomPriceCol}>
          <Text style={styles.bottomTotalLabel}>TOTAL AMOUNT</Text>
          <Text style={styles.bottomTotalPrice}>{formatCurrencyINR(pricing.grandTotal)}</Text>
        </View>
        <GoButton
          title={isSubmitting ? "Placing..." : "Place Order →"}
          variant="primary"
          loading={isSubmitting}
          onPress={() => handlePlaceOrder(false)}
          style={styles.payBtn}
        />
      </View>

      {/* Payment Failure Recovery Modal */}
      <PaymentFailureModal
        visible={showFailureModal}
        onRetry={() => handlePlaceOrder(true)}
        onSelectCod={() => {
          setPaymentMethod("cod");
          handlePlaceOrder(true);
        }}
        onClose={() => setShowFailureModal(false)}
      />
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
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl * 2,
  },
  sectionCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Square 6px
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  sectionTitle: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  addressTag: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 10,
  },
  addressName: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontWeight: "700",
    fontSize: 14,
  },
  addressDetails: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  instructionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: Spacing.sm,
  },
  instPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm, // Owner mandate: square 6px
    backgroundColor: Palette.parchment,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
  },
  instPillSelected: {
    backgroundColor: Palette.deepGreen,
    borderColor: Palette.deepGreen,
  },
  instText: {
    ...Typography.caption,
    color: Palette.ink,
    fontSize: 11,
    fontWeight: "600",
  },
  instTextSelected: {
    color: Palette.white,
    fontWeight: "700",
  },
  tipSubtext: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 2,
    marginBottom: 8,
  },
  tipRow: {
    flexDirection: "row",
    gap: 8,
  },
  tipPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radius.sm, // Square 6px
    backgroundColor: Palette.parchment,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
  },
  tipPillSelected: {
    backgroundColor: Palette.deepGreen,
    borderColor: Palette.deepGreen,
  },
  tipText: {
    ...Typography.caption,
    color: Palette.ink,
    fontWeight: "700",
    fontSize: 12,
  },
  tipTextSelected: {
    color: Palette.white,
    fontWeight: "800",
  },
  couponInputRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  couponInput: {
    ...Typography.bodyMedium,
    flex: 1,
    backgroundColor: Palette.parchment,
    borderRadius: Radius.sm, // Square 6px
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
    fontSize: 13,
    color: Palette.ink,
  },
  applyCouponBtn: {
    backgroundColor: Palette.deepGreen,
    borderRadius: Radius.sm, // Square 6px
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  applyCouponText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 0.5,
  },
  appliedBanner: {
    marginTop: 8,
    padding: 6,
    borderRadius: Radius.sm,
    backgroundColor: "#DCFCE7",
  },
  appliedText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontSize: 11,
    fontWeight: "700",
  },
  slipWrapper: {
    marginBottom: Spacing.md,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.05)",
  },
  paymentRowSelected: {
    backgroundColor: "#F5F8F4",
    marginHorizontal: -Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  paymentLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  paymentLabel: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 13,
  },
  paymentLabelSelected: {
    fontWeight: "800",
    color: Palette.deepGreen,
  },
  paymentBadge: {
    ...Typography.caption,
    fontSize: 9,
    color: Palette.textMuted,
    backgroundColor: Palette.parchment,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    marginLeft: 8,
    fontWeight: "700",
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Palette.deepGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Palette.deepGreen,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Palette.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.08)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 8,
  },
  bottomPriceCol: {
    flex: 1,
  },
  bottomTotalLabel: {
    ...Typography.caption,
    fontSize: 10,
    color: Palette.textMuted,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  bottomTotalPrice: {
    ...Typography.price,
    fontSize: 20,
    color: Palette.deepGreen,
    fontWeight: "900",
  },
  payBtn: {
    minWidth: 170,
  },
});
