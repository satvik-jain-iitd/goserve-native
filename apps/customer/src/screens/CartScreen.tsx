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
import { SafeAreaView } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { PaymentMethod } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient } from "@goserve/api-client";
import { GoButton, GoPaperSlip, GoEmptyState } from "@goserve/ui-components";
import { useCart } from "../state/CartContext";
import { PaymentFailureModal } from "./PaymentFailureModal";

export interface CartScreenProps {
  onBack: () => void;
  onOrderPlaced: () => void;
}

export const CartScreen: React.FC<CartScreenProps> = ({ onBack, onOrderPlaced }) => {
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
      Alert.alert("Invalid Coupon", "Try code WELCOME50 for ₹50 off.");
    }
  };

  const handlePlaceOrder = async (isRetry = false) => {
    try {
      setIsSubmitting(true);
      setShowFailureModal(false);

      // Simulate network interaction
      await new Promise((res) => setTimeout(res, 900));

      // Test payment failure trigger (e.g. if user specifically tests payment recovery)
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

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Your Cart</Text>
        </View>
        <GoEmptyState
          emoji="🍲"
          title="Your plate is empty"
          description="Explore our home-style thalis, rajma chawal bowls and ghee rotis."
          actionTitle="Browse Menu"
          onAction={onBack}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Order Checkout</Text>
          <Text style={styles.headerSub}>⚡ 14 Mins Delivery</Text>
        </View>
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
                  activeOpacity={0.8}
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

        {/* GoServe Paper Bill Slip */}
        <GoPaperSlip
          items={items}
          pricing={pricing}
          orderTimestamp="Just now"
          style={styles.paperSlip}
        />

        {/* Coupon Code Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>OFFERS & COUPONS</Text>
          <View style={styles.couponRow}>
            <TextInput
              value={couponInput}
              onChangeText={setCouponInput}
              placeholder="Enter coupon code (e.g. WELCOME50)"
              placeholderTextColor={Palette.muted}
              style={styles.couponInput}
              autoCapitalize="characters"
            />
            <TouchableOpacity onPress={handleApplyCoupon} style={styles.applyBtn}>
              <Text style={styles.applyBtnText}>APPLY</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Rider Tip Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>ADD TIP FOR YOUR RIDER</Text>
          <Text style={styles.tipSub}>100% of the tip goes directly to your delivery partner.</Text>
          <View style={styles.tipRow}>
            {[0, 10, 20, 30].map((amount) => {
              const isSelected = tipAmount === amount;
              return (
                <TouchableOpacity
                  key={amount}
                  activeOpacity={0.8}
                  onPress={() => setTipAmount(amount)}
                  style={[styles.tipPill, isSelected && styles.tipPillSelected]}
                >
                  <Text style={[styles.tipText, isSelected && styles.tipTextSelected]}>
                    {amount === 0 ? "No Tip" : `₹${amount}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Payment Method Selector */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>PAYMENT METHOD</Text>
          {[
            { id: "upi_intent", label: "Google Pay / PhonePe UPI", icon: "⚡" },
            { id: "cod", label: "Cash on Delivery", icon: "💵" },
            { id: "card", label: "Credit or Debit Card", icon: "💳" },
          ].map((method) => {
            const isSelected = paymentMethod === method.id;
            return (
              <TouchableOpacity
                key={method.id}
                activeOpacity={0.8}
                onPress={() => setPaymentMethod(method.id as PaymentMethod)}
                style={[styles.paymentRow, isSelected && styles.paymentRowSelected]}
              >
                <Text style={styles.paymentIcon}>{method.icon}</Text>
                <Text style={[styles.paymentLabel, isSelected && styles.paymentLabelSelected]}>
                  {method.label}
                </Text>
                <View style={styles.radioOuter}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomPriceCol}>
          <Text style={styles.bottomTotalLabel}>TOTAL TO PAY</Text>
          <Text style={styles.bottomTotalPrice}>{formatCurrencyINR(pricing.grandTotal)}</Text>
        </View>
        <GoButton
          title={isSubmitting ? "Placing Order..." : `Pay ${formatCurrencyINR(pricing.grandTotal)}`}
          onPress={() => handlePlaceOrder(false)}
          loading={isSubmitting}
          size="lg"
          style={styles.payBtn}
        />
      </View>

      {/* Payment Failure Modal Recovery */}
      <PaymentFailureModal
        visible={showFailureModal}
        onClose={() => setShowFailureModal(false)}
        onRetry={() => handlePlaceOrder(true)}
        onSelectCod={() => {
          setPaymentMethod("cod");
          handlePlaceOrder(true);
        }}
      />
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
    fontSize: 18,
    fontWeight: "800",
  },
  headerSub: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "700",
    fontSize: 11,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 110,
  },
  sectionCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  sectionTitle: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  addressTag: {
    ...Typography.caption,
    color: Palette.deepGreen,
    backgroundColor: Palette.sage,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    fontSize: 10,
    fontWeight: "800",
  },
  addressName: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontWeight: "700",
    fontSize: 14,
  },
  addressDetails: {
    ...Typography.bodySmall,
    color: Palette.muted,
    fontSize: 12,
    marginTop: 2,
  },
  instructionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  instPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Palette.parchment,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  instPillSelected: {
    backgroundColor: "rgba(69, 101, 78, 0.1)",
    borderColor: Palette.deepGreen,
  },
  instText: {
    ...Typography.caption,
    fontSize: 11,
    color: Palette.ink,
  },
  instTextSelected: {
    color: Palette.deepGreen,
    fontWeight: "700",
  },
  paperSlip: {
    marginBottom: Spacing.md,
  },
  couponRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  couponInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    ...Typography.bodyMedium,
    fontSize: 13,
  },
  applyBtn: {
    backgroundColor: Palette.deepGreen,
    paddingHorizontal: Spacing.md,
    height: 42,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  applyBtnText: {
    color: Palette.white,
    fontWeight: "800",
    fontSize: 12,
    letterSpacing: 0.5,
  },
  tipSub: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    marginTop: 2,
    marginBottom: Spacing.xs,
  },
  tipRow: {
    flexDirection: "row",
    gap: 8,
  },
  tipPill: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.md,
    backgroundColor: Palette.parchment,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  tipPillSelected: {
    backgroundColor: Palette.deepGreen,
    borderColor: Palette.deepGreen,
  },
  tipText: {
    ...Typography.bodyMedium,
    fontSize: 13,
    fontWeight: "700",
    color: Palette.ink,
  },
  tipTextSelected: {
    color: Palette.white,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    marginTop: 6,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  paymentRowSelected: {
    borderColor: Palette.deepGreen,
    backgroundColor: "rgba(69, 101, 78, 0.04)",
  },
  paymentIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  paymentLabel: {
    ...Typography.bodyMedium,
    fontSize: 14,
    color: Palette.ink,
    flex: 1,
  },
  paymentLabelSelected: {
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
    paddingBottom: Platform.OS === "ios" ? 34 : Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    shadowColor: Palette.black,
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
    color: Palette.muted,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  bottomTotalPrice: {
    ...Typography.price,
    fontSize: 20,
    color: Palette.ink,
    fontWeight: "900",
  },
  payBtn: {
    minWidth: 180,
  },
});
