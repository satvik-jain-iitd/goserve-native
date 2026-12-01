// "Your bill": port of web origin/main:app/src/screens/BillScreen.tsx (ac13c7ab).
// The slip, the Offers, who and where, how you pay, and a bottom bar that says what is missing: phone first, then the map, then Place order.
// Owner rules over web: no km for the customer (web prints it on the place row), and the bar is cut from the page by one flat line, with no shadow.
// BillView is the screen as props (the web shape); BillScreen fills it from the cart.
import React, { useRef, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import type { PricingBreakdown } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { calculateCartPricing } from "@goserve/validation";
import { apiClient } from "@goserve/api-client";
import { GoIcon } from "@goserve/ui-components";
import { useCart } from "../state/CartContext";
import { PaperBillDocket, BillLineItem } from "../components/PaperBillDocket";
import { DeliveryDetailsCard, isPhone } from "../components/DeliveryDetailsCard";
import { DoorPaymentMethod, DoorPaymentType } from "../components/DoorPaymentMethod";

// Web lib/errorLines.ts: the server's words never reach the screen.
export const TRY_LATER = "We could not place your order. Nothing was charged. Try again in a minute.";
export const CODE_INVALID = "That code is not valid.";

export interface BillViewProps {
  lines: BillLineItem[];
  pricing: PricingBreakdown;
  kitchenName: string;
  pin?: string | null;
  address: string;
  confirmed: boolean; // the place has a point the customer set
  onChangePlace: () => void;
  onConfirmPlace: () => void;
  note: string;
  onNote: (v: string) => void;
  phone: string;
  savedPhone?: string | null;
  onPhone: (v: string) => void;
  codeError: string | null;
  onApply: (code: string) => void;
  onRemove: () => void;
  door: DoorPaymentType | null;
  onDoor: (v: DoorPaymentType) => void;
  sending: boolean;
  error: string | null;
  onBack: () => void;
  onPlace: () => void;
  testID?: string;
}

export const BillView: React.FC<BillViewProps> = ({
  lines, pricing, kitchenName, pin, address, confirmed, onChangePlace, onConfirmPlace, note, onNote, phone, savedPhone, onPhone,
  codeError, onApply, onRemove, door, onDoor, sending, error, onBack, onPlace, testID = "bill-screen",
}) => {
  const insets = useSafeAreaInsets();
  const [typed, setTyped] = useState("");
  const phoneRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const empty = lines.length === 0;
  const phoneOk = isPhone(phone);
  const needPhone = !empty && !phoneOk;
  const needMap = !empty && phoneOk && !confirmed;
  const total = formatCurrencyINR(pricing.grandTotal);
  const coupon = pricing.appliedCoupon;
  // ponytail: web also has "Fix the bill first" (a sold-out dish, with the swap sheet), "Try again" / "No price yet" (the quote failed),
  // grey loading bars, the whole-screen OfflineEmpty, the "kitchen changed" line under the title and a "Sign in" way out.
  // The mock client has no quote, no sold-out answer and no sign-in refusal, so none of them can happen here. Port them with the real quote call.
  return (
    <View style={s.screen} testID={testID}>
      <View style={[s.head, { paddingTop: Math.max(insets.top, Spacing.base) + Spacing.sm }]}>
        <TouchableOpacity style={s.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to menu"><Text style={s.backMark}>‹</Text></TouchableOpacity>
        <Text style={s.h1} accessibilityRole="header">Your bill</Text>
      </View>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <PaperBillDocket kitchenName={kitchenName} pin={pin} items={lines} deliveryFee={pricing.deliveryFee} packagingFee={pricing.packagingFee} platformFee={pricing.platformFee}
          taxAmount={pricing.gstAmount} discount={pricing.discountAmount} couponCode={coupon} total={pricing.grandTotal} onBack={onBack} />
        {!empty && (
          <>
            {/* ponytail: web lists the quote's offers here and hides the block when there are none. The mock client has no offers list, so only the code box and the applied code show. */}
            <View style={s.offers} accessibilityLabel="Offers">
              <Text style={s.small}>Offers</Text>
              {!!coupon && (
                <View style={s.offer}>
                  <View style={s.tick}><GoIcon.Check size={12} color={Palette.onPrimary} /></View>
                  <Text style={[s.code, s.mono]}>{coupon}</Text>
                  <Text style={s.save}>Save {formatCurrencyINR(pricing.discountAmount)}</Text>
                  <TouchableOpacity style={s.link} onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Remove ${coupon}`}><Text style={s.linkText}>Remove</Text></TouchableOpacity>
                </View>
              )}
              <View style={s.codeRow}>
                <TextInput style={[s.input, s.mono, !!codeError && s.inputBad]} placeholder="Have a code?" placeholderTextColor={Palette.muted} autoCapitalize="characters" maxLength={40}
                  value={typed} onChangeText={(t) => setTyped(t.toUpperCase())} onSubmitEditing={() => typed.trim() && onApply(typed)} accessibilityLabel="Have a code?" />
                <TouchableOpacity style={s.ghost} onPress={() => typed.trim() && onApply(typed)} accessibilityRole="button" accessibilityLabel="Apply code"><Text style={s.linkText}>Apply</Text></TouchableOpacity>
              </View>
              {!!codeError && <Text style={s.error} accessibilityRole="alert">{codeError}</Text>}
            </View>
            <DeliveryDetailsCard phone={phone} savedPhone={savedPhone} onPhone={onPhone} phoneRef={phoneRef} addressText={address} onChangeAddress={onChangePlace} note={note} onChangeNote={onNote} />
            <DoorPaymentMethod selectedMethod={door} onSelectMethod={onDoor} />
            {!!error && <Text style={[s.error, s.placeError]} accessibilityRole="alert">{error}</Text>}
          </>
        )}
      </ScrollView>
      {!empty && (
        <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}>
          {/* The total sits near the button; the button says only the action. */}
          <View style={s.footRow}><Text style={s.footLabel}>To pay at the door</Text><Text style={[s.footTotal, s.mono]} testID="bill-foot-total">{total}</Text></View>
          <TouchableOpacity style={[s.bar, sending && s.off]} disabled={sending} activeOpacity={0.85} accessibilityRole="button" testID="bill-place"
            onPress={needPhone ? () => phoneRef.current?.focus() : needMap ? onConfirmPlace : onPlace}>
            <Text style={s.barText}>{sending ? "Placing…" : needPhone ? (phone.trim() ? "Check your phone number ›" : "Add your phone number ›") : needMap ? "Confirm on the map ›" : "Place order ›"}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export interface BillScreenProps {
  onBack: () => void;
  onOrderPlaced: () => void;
  onChangeAddress?: () => void;
  kitchenName?: string;
  testID?: string;
}

export const BillScreen: React.FC<BillScreenProps> = ({ onBack, onOrderPlaced, onChangeAddress, kitchenName = "GoServe Central Patna", testID }) => {
  const { items, pricing, clearCart, address, couponCode, setCouponCode, setActiveOrder } = useCart();
  const saved = (address.contactPhone ?? "").replace(/\D/g, "").slice(-10); // "+91 98765 43210" -> the ten digits
  const [phone, setPhone] = useState(saved);
  const [door, setDoor] = useState<DoorPaymentType | null>("cash"); // ponytail: web reads the methods Admin has on (payment_methods_on) and picks from them; the mock client has no such read, so both show and cash, the first, is picked
  const [note, setNote] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = (raw: string) => {
    const code = raw.trim().toUpperCase();
    // ponytail: web asks the server (the quote) if a code is good; here the local price maker is asked, so only the codes it knows pass.
    const ok = calculateCartPricing(items, 0, code).discountAmount > 0;
    setCodeError(ok ? null : CODE_INVALID);
    if (ok) setCouponCode(code);
  };

  const place = async () => {
    setSending(true);
    setError(null);
    try {
      const order = await apiClient.createOrder({
        items,
        address: { ...address, contactPhone: phone, deliveryInstructions: note },
        paymentMethod: door === "upi_door" ? "upi_intent" : "cod",
        tipAmount: 0,
        couponCode,
      });
      setActiveOrder(order);
      clearCart();
      onOrderPlaced();
    } catch {
      setError(TRY_LATER); // ponytail: web has one line per refusal code (customerLine); the mock client throws no codes
    } finally {
      setSending(false);
    }
  };

  const point = address.location;
  return (
    <BillView
      testID={testID}
      lines={items.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, price: i.price }))}
      pricing={pricing}
      kitchenName={kitchenName}
      pin={address.pincode}
      address={[address.houseNumber, address.streetName].filter(Boolean).join(", ")}
      confirmed={!!point && Number.isFinite(point.latitude) && Number.isFinite(point.longitude)}
      onChangePlace={onChangeAddress ?? onBack}
      onConfirmPlace={onChangeAddress ?? onBack}
      note={note} onNote={setNote}
      phone={phone} savedPhone={saved} onPhone={setPhone}
      codeError={codeError} onApply={apply} onRemove={() => { setCodeError(null); setCouponCode(undefined); }}
      door={door} onDoor={setDoor}
      sending={sending} error={error}
      onBack={onBack} onPlace={place}
    />
  );
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Palette.cream },
  head: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.base, paddingBottom: Spacing.md },
  back: { width: 44, height: 44, justifyContent: "center" },
  backMark: { fontSize: 32, lineHeight: 36, color: Palette.ink },
  h1: { ...Typography.title, color: Palette.ink },
  scroll: { paddingHorizontal: Spacing.base, paddingBottom: Spacing.lg },
  mono: { fontFamily: FontFamilies.mono },
  small: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.muted },
  offers: { marginTop: Spacing.base, gap: Spacing.sm },
  offer: { flexDirection: "row", alignItems: "center", gap: Spacing.md, minHeight: 48, paddingHorizontal: Spacing.md, borderWidth: 2, borderColor: Palette.primary, borderRadius: Radius.sm, backgroundColor: Palette.surface },
  tick: { width: 20, height: 20, borderRadius: 10, backgroundColor: Palette.primary, alignItems: "center", justifyContent: "center" },
  code: { flex: 1, fontSize: 13, color: Palette.ink },
  save: { ...Typography.bodySmall, color: Palette.ink },
  link: { minHeight: 44, justifyContent: "center" },
  linkText: { ...Typography.bodyMedium, color: Palette.primary },
  codeRow: { flexDirection: "row", gap: Spacing.sm },
  input: { flex: 1, height: 44, paddingHorizontal: Spacing.md, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, backgroundColor: Palette.surface, fontSize: 14, color: Palette.ink },
  inputBad: { borderColor: Palette.error },
  ghost: { height: 44, paddingHorizontal: Spacing.base, borderWidth: 1, borderColor: Palette.primary, borderRadius: Radius.sm, justifyContent: "center" },
  error: { ...Typography.bodySmall, color: Palette.error },
  placeError: { marginTop: Spacing.md },
  // One flat line across the full width cuts the bar from the page.
  foot: { borderTopWidth: 1, borderTopColor: Palette.hairline, backgroundColor: Palette.surface, paddingHorizontal: Spacing.base, paddingTop: Spacing.md, gap: Spacing.sm },
  footRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  footLabel: { ...Typography.bodySmall, color: Palette.muted },
  footTotal: { ...Typography.titleMedium, color: Palette.ink },
  bar: { height: 52, borderRadius: Radius.sm, backgroundColor: Palette.primary, alignItems: "center", justifyContent: "center" },
  barText: { ...Typography.bodyMedium, color: Palette.onPrimary },
  off: { opacity: 0.6 },
});
