// "Your bill": port of web origin/main:app/src/screens/BillScreen.tsx, parity pass 1 (states bill, bill-far and
// bill-kitchen-changed at 62d2cf4, measured as a phone draws them).
// The slip, the Offers, who and where, how you pay, and a foot that says what is missing: phone first, then the map, then Place order.
// Owner rules over web: no km for the customer (web prints it on the place row), and amounts read "Rs" (DEC-22).
// BillView is the screen as props (the web shape); BillScreen fills it from the cart.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, TextInput, Pressable, Platform, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { PricingBreakdown } from "@goserve/domain-models";
import { formatRupees } from "@goserve/shared-utils";
import { calculateCartPricing } from "@goserve/validation";
import { apiClient } from "@goserve/api-client";
import { InkButton, InkChangeRow, InkField, InkHead, InkIcon, InkInput, InkPayRow, InkSlip, InkSlipLine, InkSlipRule, InkSmallButton, formLayout, inkType, sheetFoot, slipLayout, useInk, type InkTokens } from "@goserve/ui-components";
import { useCart } from "../state/CartContext";

// Web lib/errorLines.ts: the server's words never reach the screen.
export const TRY_LATER = "We could not place your order. Nothing was charged. Try again in a minute.";
export const CODE_INVALID = "That code is not valid.";
export const NOTE_MAX = 200;
export const isPhone = (text: string): boolean => /^[6-9]\d{9}$/.test(text);   // web lib/profile.ts

export type DoorPaymentType = "upi_door" | "cash";
// Web lib/doorMethods.ts: cash first, then UPI.
export const DOOR_METHODS: { id: DoorPaymentType; label: string; sub: string | null }[] = [
  { id: "cash", label: "Cash at the door", sub: null },
  { id: "upi_door", label: "UPI at the door", sub: "Scan the rider's QR with any UPI app" },
];

/** One dish on the bill. `was`: its price at the kitchen before (struck); `gone`: this kitchen does not make it (struck row). */
export interface BillLineItem { id: string; name: string; quantity: number; price: number; was?: number; gone?: boolean }

const paise = (rupees: number) => Math.round(rupees * 100);
const money = (rupees: number) => formatRupees(paise(rupees));
// Web prints the slip's rows without a unit; only "To pay" carries one.
const plain = (rupees: number) => money(rupees).replace(/^Rs[\s\u00a0]/, "");

export interface BillViewProps {
  lines: BillLineItem[];
  pricing: PricingBreakdown;
  kitchenName: string;
  pin?: string | null;
  address: string;
  far?: boolean;           // the phone is far from this place: the row says so (no distance, owner rule)
  confirmed: boolean;      // the place has a point the customer set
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
  methods?: DoorPaymentType[];
  onDoor: (v: DoorPaymentType) => void;
  under?: string | null;   // one line under the title (web: "The kitchen changed. Prices are new.")
  soldOut?: { name: string; line?: string; onRemove: () => void } | null;   // a dish this kitchen does not make: the box with its one way out
  sending: boolean;
  error: string | null;
  onBack: () => void;
  onPlace: () => void;
  testID?: string;
}

/** The Bill's own numbers from web's ui.css, as plain values so a test can hold them against what a phone draws. */
export const billLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    screen: { flex: 1, backgroundColor: color.mdBackground },
    // .ui-add-more: a ghost button, 44 high, 16 inside, Anek 600 14, at the start
    addMore: { alignSelf: "flex-start", minHeight: 44, paddingHorizontal: 16, borderWidth: 1, borderColor: color.mdPrimary, borderRadius: size.radiusS, justifyContent: "center" },
    addMoreText: { ...inkType("body", 600, 14, 20.3), color: color.mdPrimary },
    // .ui-empty-slip: 32 above, 8 at the sides, 24 under; the title Bricolage 800 24
    empty: { paddingTop: 32, paddingHorizontal: 8, paddingBottom: 24, gap: 8, alignItems: "center" },
    emptyTitle: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdOnSurface },
    emptyMeta: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    // .ui-swap: 12 above, 20 at the sides; 12 and 16 inside; a 1 px line in the error colour, corners 6; the reason 600 in that colour
    swap: { marginTop: 12, marginHorizontal: size.gutter, paddingVertical: 12, paddingHorizontal: 16, gap: 12, borderWidth: 1, borderColor: color.mdError, borderRadius: size.radiusS },
    swapReason: { ...inkType("body", 600, 16, 23.2), color: color.mdError },
    swapButton: { minHeight: 44, borderWidth: 1, borderColor: color.mdPrimary, borderRadius: size.radiusS, alignItems: "center", justifyContent: "center" },
    swapButtonText: { ...inkType("body", 600, 16, 23.2), color: color.mdPrimary },
    // Offers (web's inline styles): 16 above, 20 at the sides, 8 apart
    offers: { marginTop: 16, marginHorizontal: size.gutter, gap: 8 },
    offersHead: { marginBottom: 4, ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    offer: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingHorizontal: 12, borderWidth: 2, borderColor: color.mdPrimary, borderRadius: size.radiusS, backgroundColor: color.mdSurface },
    tick: { width: 20, height: 20, borderRadius: 10, backgroundColor: color.mdPrimary, alignItems: "center", justifyContent: "center" },
    offerCode: { flex: 1, ...inkType("mono", 500, 13, 18.85), color: color.mdOnSurface },
    offerSave: { ...inkType("body", 600, 13, 18.85), color: color.mdOnSurface },
    offerAct: { ...inkType("body", 600, 14, 20.3), color: color.mdPrimary },
    codeRow: { flexDirection: "row", gap: 8, marginTop: 4 },
    codeBox: { flex: 1, height: 44, paddingHorizontal: 12, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.mdSurface, ...inkType("mono", 400, 14, 20.3), color: color.mdOnSurface },
    codeApply: { height: 44, paddingHorizontal: 16, borderWidth: 1, borderColor: color.mdPrimary, borderRadius: size.radiusS, justifyContent: "center" },
    codeError: { ...inkType("body", 400, 13, 18.85), color: color.mdError },
    // .ui-sticky.float.bill-foot: the page colour, a 1 px line on top and the shadow upward; 8 at the top, 20 at the sides,
    // 24 under (above Android's gesture bar; the home bar's room on an iPhone); the row (14 and the mono 700 16) 8 above the bar
    foot: { paddingTop: 8, paddingHorizontal: size.gutter, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, backgroundColor: color.mdBackground, boxShadow: [...shadow.elevUp] },
    footRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginBottom: 8 },
    footWords: { ...inkType("body", 400, 14, 20.3), color: color.mdOnSurface },
    footTotal: { ...inkType("mono", 700, 16, 23.2), color: color.mdOnSurface },
  }) as const;

export const BillView: React.FC<BillViewProps> = ({
  lines, pricing, kitchenName, pin, address, far = false, confirmed, onChangePlace, onConfirmPlace, note, onNote, phone, savedPhone, onPhone,
  codeError, onApply, onRemove, door, methods = ["cash", "upi_door"], onDoor, under, soldOut, sending, error, onBack, onPlace, testID = "bill-screen",
}) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const s = billLayout(tokens);
  const f = formLayout(tokens);
  const sl = slipLayout(tokens);
  const [typed, setTyped] = useState("");
  const [changing, setChanging] = useState(false);   // web board BC1: Change turns the saved row into the field, in place
  const phoneRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const empty = lines.length === 0;
  const phoneOk = isPhone(phone);
  const needPhone = !empty && !soldOut && !phoneOk;   // story 1574: phone first, then the map, then Place order
  const needMap = !empty && !soldOut && phoneOk && !confirmed;
  const ready = !empty && !soldOut && confirmed && phoneOk;
  const off = !(ready || needMap || needPhone) || sending;
  const savedRow = !!savedPhone && isPhone(savedPhone) && phone === savedPhone && !changing;
  const coupon = pricing.appliedCoupon;
  const head = [kitchenName, pin].filter(Boolean).join(" · ");
  const verb = sending ? "Placing…" : soldOut ? "Fix the bill first" : needPhone ? (phone.trim() ? "Check your phone number ›" : "Add your phone number ›") : needMap ? "Confirm on the map ›" : "Place order ›";
  // ponytail: web also has "Try again" / "No price yet" (the quote failed), grey loading bars, the whole-screen OfflineEmpty,
  // the swap sheet (a sold-out dish with one to swap in) and a "Sign in" way out. The mock client has no quote, no
  // sold-out answer and no sign-in refusal, so none of them can happen here. Port them with the real quote call.
  return (
    <View style={s.screen as ViewStyle} testID={testID}>
      <InkHead title="Your bill" onBack={onBack} backLabel="Back to menu" chevron under={under} testID="bill-head" />
      <ScrollView contentContainerStyle={{ paddingBottom: 8 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <InkSlip head={head} label={empty ? "Empty bill" : "Items"} testID="bill-slip">
          {empty ? (
            <View style={s.empty as ViewStyle}>
              <Text style={s.emptyTitle as TextStyle} accessibilityRole="header">Nothing on it yet</Text>
              <Text style={s.emptyMeta}>Add a dish from the menu.</Text>
              <InkSmallButton label="See the menu" onPress={onBack} />
            </View>
          ) : (
            <View style={sl.lines as ViewStyle}>
              {lines.map((l) => <InkSlipLine key={l.id} words={`${l.quantity} × ${l.name}`} figure={plain(l.price * l.quantity)} was={l.was !== undefined ? plain(l.was * l.quantity) : undefined} gone={l.gone} />)}
              <InkSlipLine words="Delivery" figure={pricing.deliveryFee > 0 ? plain(pricing.deliveryFee) : "Free"} />
              {pricing.packagingFee > 0 && <InkSlipLine words="Packaging" figure={plain(pricing.packagingFee)} />}
              {/* ponytail: web has no platform fee; native's price maker (packages/validation) adds one, so it is listed: what is counted is listed. Drop the row when the fee goes. */}
              {pricing.platformFee > 0 && <InkSlipLine words="Platform fee" figure={plain(pricing.platformFee)} />}
              {pricing.gstAmount > 0 && <InkSlipLine words="Tax" figure={plain(pricing.gstAmount)} />}
              {pricing.discountAmount > 0 && <InkSlipLine words={coupon ? `Discount · ${coupon}` : "Discount"} figure={`−${plain(pricing.discountAmount)}`} />}
            </View>
          )}
          <InkSlipRule />
          <View style={sl.total as ViewStyle}>
            <Text style={[sl.totalWord, empty && { color: tokens.color.textMuted }]}>To pay</Text>
            <Text style={[sl.totalFigure, empty && { color: tokens.color.textMuted }]} testID="bill-total">{money(pricing.grandTotal)}</Text>
          </View>
          {!empty && (
            <Pressable style={s.addMore as ViewStyle} onPress={onBack} accessibilityRole="button" testID="bill-add-more">
              <Text style={s.addMoreText}>+ Add more</Text>
            </Pressable>
          )}
        </InkSlip>
        {soldOut && (
          <View style={s.swap as ViewStyle} accessibilityRole="alert">
            <Text style={s.swapReason}>{soldOut.line ?? `${soldOut.name} is sold out.`}</Text>
            <Pressable style={s.swapButton as ViewStyle} onPress={soldOut.onRemove} accessibilityRole="button" testID="bill-take-out"><Text style={s.swapButtonText}>Take it out</Text></Pressable>
          </View>
        )}
        {!empty && !!coupon && (
          // Web shows Offers only when the quote lists offers or a code is on the bill; the mock client has no offers list, so the applied code shows with its box.
          <View style={s.offers as ViewStyle} accessibilityLabel="Offers">
            <Text style={s.offersHead} accessibilityRole="header">Offers</Text>
            <View style={s.offer as ViewStyle}>
              <View style={s.tick as ViewStyle}><InkIcon name="tick" size={12} color={tokens.color.mdOnPrimary} /></View>
              <Text style={s.offerCode}>{coupon}</Text>
              <Text style={s.offerSave}>Save {money(pricing.discountAmount)}</Text>
              <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Remove ${coupon}`} style={{ minHeight: 44, justifyContent: "center" }}><Text style={s.offerAct}>Remove</Text></Pressable>
            </View>
            <View style={s.codeRow as ViewStyle}>
              <TextInput style={[s.codeBox as TextStyle, !!codeError && { borderColor: tokens.color.mdError }]} placeholder="Have a code?" placeholderTextColor={f.eg} autoCapitalize="characters" maxLength={40}
                value={typed} onChangeText={(t) => setTyped(t.toUpperCase())} onSubmitEditing={() => typed.trim() && onApply(typed)} accessibilityLabel="Have a code?" />
              <Pressable style={s.codeApply as ViewStyle} onPress={() => typed.trim() && onApply(typed)} accessibilityRole="button" accessibilityLabel="Apply code"><Text style={s.offerAct}>Apply</Text></Pressable>
            </View>
            {!!codeError && <Text style={s.codeError} accessibilityRole="alert">{codeError}</Text>}
          </View>
        )}
        {!empty && (
          <View style={f.form as ViewStyle}>
            {savedRow
              ? <InkChangeRow small="The rider calls you on" words={phone} mono onChange={() => setChanging(true)} changeLabel="Change phone number" testID="bill-phone-row" />
              : (
                <InkField label="Phone number · the rider calls you on it">
                  <InkInput inputRef={phoneRef} mono keyboardType="number-pad" maxLength={10} placeholder="10 digit number" value={phone}
                    onChangeText={(t) => onPhone(t.replace(/\D/g, ""))} autoFocus={changing} autoComplete="tel" accessibilityLabel="Phone number" testID="bill-phone" />
                </InkField>
              )}
            <InkChangeRow small={far ? "Far from your current location" : "Serving at"} words={address.trim() || "Not set yet"} onChange={onChangePlace} changeLabel="Change address" label="Serving at" testID="bill-place-row" />
            <View style={f.field as ViewStyle}>
              <Text style={f.label}>Note for the kitchen (optional)</Text>
              <InkInput rows={2} maxLength={NOTE_MAX} placeholder="e.g. less spicy, no onion" value={note} onChangeText={onNote} accessibilityLabel="Note for the kitchen" testID="bill-note" />
              <Text style={f.count}>{note.length} / {NOTE_MAX}</Text>
            </View>
            {door && (
              <View accessibilityRole="radiogroup">
                <Text style={f.legend}>How you pay · nothing is charged now</Text>
                <View style={f.pay as ViewStyle}>
                  {DOOR_METHODS.filter((m) => methods.includes(m.id)).map((m) => <InkPayRow inForm key={m.id} label={m.label} sub={m.sub} on={door === m.id} onPick={() => onDoor(m.id)} testID={`pay-${m.id}`} />)}
                  {methods.length === 0 && <Text style={f.paySub}>You pay at the door.</Text>}
                </View>
              </View>
            )}
            {!!error && <Text style={f.error} accessibilityRole="alert">{error}</Text>}
          </View>
        )}
      </ScrollView>
      {!empty && (
        <View style={[s.foot as ViewStyle, { paddingBottom: sheetFoot(Platform.OS, insets.bottom) }]}>
          {/* The total sits near the button; the button says only the action (owner rule M146). */}
          <View style={s.footRow as ViewStyle}><Text style={s.footWords}>To pay at the door</Text><Text style={s.footTotal} testID="bill-foot-total">{money(pricing.grandTotal)}</Text></View>
          {/* web: .ui-btn.bar carries the larger shadow; an off button has none (ui.css 948) */}
          <InkButton label={verb} testID="bill-place" disabled={off} style={off ? undefined : { boxShadow: [...tokens.shadow.elev2] }}
            onPress={needPhone ? () => phoneRef.current?.focus() : needMap ? onConfirmPlace : onPlace} />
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
  // Web App.tsx: the methods Admin has on are read when the Bill opens; the pick holds while it stays on, else the first on.
  const [methods, setMethods] = useState<DoorPaymentType[] | null>(null);   // null: the read has not answered yet
  useEffect(() => { let on = true; void apiClient.getDoorMethods().then((m) => { if (on) setMethods(m); }); return () => { on = false; }; }, []);
  const [pick, setDoor] = useState<DoorPaymentType | null>("cash");
  const door: DoorPaymentType | null = methods && pick && methods.includes(pick) ? pick : methods?.[0] ?? null;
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
      kitchenName={apiClient.kitchenName() ?? kitchenName}
      pin={address.pincode}
      address={[address.houseNumber, address.streetName].filter(Boolean).join(", ")}
      confirmed={!!point && Number.isFinite(point.latitude) && Number.isFinite(point.longitude)}
      onChangePlace={onChangeAddress ?? onBack}
      onConfirmPlace={onChangeAddress ?? onBack}
      note={note} onNote={setNote}
      phone={phone} savedPhone={saved} onPhone={setPhone}
      codeError={codeError} onApply={apply} onRemove={() => { setCodeError(null); setCouponCode(undefined); }}
      door={door} methods={methods ?? []} onDoor={setDoor}
      sending={sending} error={error}
      onBack={onBack} onPlace={place}
    />
  );
};
