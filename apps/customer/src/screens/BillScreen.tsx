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
import { apiClient, liveAuth, liveBrain, liveOrder, quoteToPricing, type LiveQuote } from "@goserve/api-client";
import { generateUUID } from "@goserve/shared-utils";
import { appStore, InkButton, InkChangeRow, InkField, InkHead, InkIcon, InkInput, InkPayRow, InkPending, InkSlip, InkSlipLine, InkSlipRule, InkSmallButton, ScrollCue, formLayout, inkType, sheetFoot, slipLayout, useInk, type InkTokens } from "@goserve/ui-components";
import { LaterSlotCard } from "../brain/LaterSlotCard";
import { nudgeWatch, type NudgeWatchInput } from "../brain/nudgeWatch";
import { useCart } from "../state/CartContext";
import OfflineEmpty from "./OfflineEmpty";

// Web lib/errorLines.ts: the server's words never reach the screen.
export const TRY_LATER = "We could not place your order. Nothing was charged. Try again in a minute.";
export const CODE_INVALID = "That code is not valid.";
/** S26a, web lib/useOffers.ts 30 (d7bd130): a refused code shows the quote's own words; with none, our line. */
export const codeLine = (message: string | undefined): string => message?.trim() || CODE_INVALID;
export const NOTE_MAX = 200;
export const isPhone = (text: string): boolean => /^[6-9]\d{9}$/.test(text);   // web lib/profile.ts
/** Web App.tsx `dead` (story 619): the first dish on the Bill, in the Bill's order, that the menu marks sold out. */
export const firstSoldOut = (items: { menuItemId: string }[], menu: { id: string; stockStatus: string }[]): string | undefined =>
  items.find((i) => menu.some((m) => m.id === i.menuItemId && m.stockStatus === "sold_out"))?.menuItemId;
/** Web App.tsx 1132 (story 1417, FND-0176): a live order carries the customer's own name, else the sign-in name. */
export const orderName = (name: string, signInName: string): string => name.trim() || signInName;
/** Web App.tsx 146, 1099, 1264, 1306 (S19b, FND-0188): the Bill's phone starts from the address's phone, else the signed-in
 *  customer's own phone, as ten digits ("+91 98765 43210" -> "9876543210"). */
export const startPhone = (addressPhone: string | undefined, customerPhone: string): string =>
  ((addressPhone ?? "").replace(/\D/g, "") || customerPhone.replace(/\D/g, "")).slice(-10);
/** S19c: the field shows the saved phone (which may come after the Bill opened) until the customer types; then what they typed. */
export const shownPhone = (typed: string, saved: string, touched: boolean): string => (touched ? typed : saved);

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
  onSignIn?: () => void;   // web story 1580: the sign-in line carries its own way out, a Sign in button under it
  onBack: () => void;
  onPlace: () => void;
  /** Story 1775: the price (the server's quote) is on its way: grey bars stand in the total's place. */
  loading?: boolean;
  /** Story 1766: the price could not be had ("offline": no internet; "server": reached, no price). Try again asks again. */
  failure?: "offline" | "server" | null;
  onRetry?: () => void;
  /** False until the server's price is in (live data); the sample data's price is always in. */
  quoted?: boolean;
  /** The delivery fee this app loaded (rupees), shown in the Delivery row until the price comes (story 1775). */
  fee?: number | null;
  later?: React.ComponentProps<typeof LaterSlotCard> | null;   // 7-S16: the later-slot offer at the end of the page. Left out or null: no card (nothing shows it yet)
  testID?: string;
}

// Web's bar text is the rupee sign and three spaces, drawn clear (ui.css 1115); the product never writes the sign, and in
// the mono face every letter is one width, so four clear spaces keep the same size (web: 4 x 16.8 at 28).
const CLEAR4 = "\u00a0".repeat(4);
/** Web lib/errorLines.ts NO_PRICE (story 1766). */
export const NO_PRICE = "We could not get your price. Try again in a minute.";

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
    // CR-0025 (web 8028c403): "Take it out", the one action that fixes the bill, is the filled button
    swapButton: { minHeight: 44, borderWidth: 1, borderColor: color.mdPrimary, backgroundColor: color.mdPrimary, borderRadius: size.radiusS, alignItems: "center", justifyContent: "center" },
    swapButtonText: { ...inkType("body", 600, 16, 23.2), color: color.mdOnPrimary },
    // Offers (web's inline styles): 16 above, 20 at the sides, 8 apart
    offers: { marginTop: 16, marginHorizontal: size.gutter, gap: 8 },
    offersHead: { marginBottom: 4, ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    offer: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingHorizontal: 12, borderWidth: 2, borderColor: color.mdPrimary, borderRadius: size.radiusS, backgroundColor: color.mdSurface },
    tick: { width: 20, height: 20, borderRadius: 10, backgroundColor: color.mdPrimary, alignItems: "center", justifyContent: "center" },
    offerCode: { flex: 1, ...inkType("mono", 500, 13, 18.85), color: color.mdOnSurface },
    offerSave: { ...inkType("body", 600, 13, 18.85), color: color.mdOnSurface },
    offerAct: { ...inkType("body", 600, 14, 20.3), color: color.mdPrimary },
    codeRow: { flexDirection: "row", gap: 8, marginTop: 4 },
    codeBox: { flex: 1, height: 44, paddingHorizontal: 12, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, backgroundColor: color.mdSurface, ...inkType("mono", 400, 14, 20.3), color: color.mdOnSurface },
    codeApply: { height: 44, paddingHorizontal: 16, borderWidth: 1, borderColor: color.mdPrimary, borderRadius: size.radiusS, justifyContent: "center" },
    codeError: { ...inkType("body", 400, 13, 18.85), color: color.mdError },
    // .ui-sticky.float.bill-foot: the page colour, a 1 px line on top and the shadow upward; 8 at the top, 20 at the sides,
    // 24 under (above Android's gesture bar; the home bar's room on an iPhone); the row (14 and the mono 700 16) 8 above the bar
    foot: { paddingTop: 8, paddingHorizontal: size.gutter, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, backgroundColor: color.mdBackground, boxShadow: [...shadow.elevUp] },
    footRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginBottom: 8 },
    footWords: { ...inkType("body", 400, 14, 20.3), color: color.mdOnSurface },
    footTotal: { ...inkType("mono", 700, 16, 23.2), color: color.mdOnSurface },
    // .ui-slip-total span.ui-noprice (ui.css 1127-1129): small, mono 500, muted, in the total's slot (28 x 1.46 high);
    // the row's items start at the top and "To pay" keeps its top (11.7)
    noPrice: { ...inkType("mono", 500, 14, 20.3), color: color.textMuted, minHeight: 28 * 1.46, textAlignVertical: "center", lineHeight: 28 * 1.46 },
    noPriceWord: { marginTop: 11.7 },
    // .ui-sticky .ui-bar-note.ui-bar-fail (ui.css 508, 1125-1126): over the foot, 6 above and under, the gutter at the
    // sides, centred; the page colour, a 1 px sage line on top; Anek 600 14 in full ink; the mark 18 round in a 2 px ring
    // web sets it at bottom: 100% of the foot's padding box, so it covers the foot's 1 px top line: -1 under, drawn over the foot
    failNote: { marginBottom: -1, zIndex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 6, paddingHorizontal: size.gutter, backgroundColor: color.mdBackground, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant },
    failText: { ...inkType("body", 600, 14, 20.3), color: color.mdOnSurface, textAlign: "center", flexShrink: 1 },
    failMark: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: color.mdOnSurface, alignItems: "center", justifyContent: "center" },
    failMarkText: { ...inkType("body", 700, 12, 12), color: color.mdOnSurface, textAlign: "center" },
  }) as const;

export const BillView: React.FC<BillViewProps> = ({
  lines, pricing, kitchenName, pin, address, far = false, confirmed, onChangePlace, onConfirmPlace, note, onNote, phone, savedPhone, onPhone,
  codeError, onApply, onRemove, door, methods = ["cash", "upi_door"], onDoor, under, soldOut, sending, error, onSignIn, onBack, onPlace, testID = "bill-screen",
  loading = false, failure = null, onRetry, quoted = true, fee = null, later,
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
  const noPrice = !!failure && !quoted && !loading && !empty && !soldOut;   // story 1766: no price, no Place order; the total says so, one line says why, the button asks again
  const off = !(ready || needMap || needPhone || noPrice) || sending || (loading && !needPhone && !needMap);
  const savedRow = !!savedPhone && isPhone(savedPhone) && phone === savedPhone && !changing;
  const coupon = pricing.appliedCoupon;
  const head = [kitchenName, pin].filter(Boolean).join(" · ");
  const verb = sending ? "Placing…" : soldOut ? "Fix the bill first" : noPrice ? "Try again" : needPhone ? (phone.trim() ? "Check your phone number ›" : "Add your phone number ›") : needMap ? "Confirm on the map ›" : "Place order ›";
  // Story 1785: no internet and no price yet: the whole Bill is the shared no-internet screen; its state stays in the cart.
  if (failure === "offline" && !quoted && !loading && !empty && !soldOut && onRetry) return <OfflineEmpty onRetry={onRetry} />;
  // ponytail: web also has the swap sheet (a sold-out dish with one to swap in; only with the offers on). Upgrade: port it.
  return (
    <View style={s.screen as ViewStyle} testID={testID}>
      <InkHead title="Your bill" onBack={onBack} backLabel="Back to menu" chevron under={under} testID="bill-head" />
      {/* CR-0024: the shared scroll cue; the list ends on the foot (or the no-price line), both the page colour */}
      <ScrollCue testID="bill-cue">{(cue) => (
      <ScrollView {...cue} contentContainerStyle={{ paddingBottom: 8 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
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
              {/* web: the quote's fee, else the fee this app loaded, else a bar while the price comes, else a dash with no price */}
              <InkSlipLine words="Delivery" figure={quoted ? (pricing.deliveryFee > 0 ? plain(pricing.deliveryFee) : "Free") : fee !== null ? (fee > 0 ? plain(fee) : "Free") : noPrice ? "—" : "Free"} pending={!quoted && fee === null && loading ? 2 : undefined} />
              {quoted && pricing.packagingFee > 0 && <InkSlipLine words="Packaging" figure={plain(pricing.packagingFee)} />}
              {/* ponytail: web has no platform fee; native's price maker (packages/validation) adds one, so it is listed: what is counted is listed. Drop the row when the fee goes. */}
              {quoted && pricing.platformFee > 0 && <InkSlipLine words="Platform fee" figure={plain(pricing.platformFee)} />}
              {quoted && pricing.gstAmount > 0 && <InkSlipLine words="Tax" figure={plain(pricing.gstAmount)} />}
              {quoted && pricing.discountAmount > 0 && <InkSlipLine words={coupon ? `Discount · ${coupon}` : "Discount"} figure={`−${plain(pricing.discountAmount)}`} />}
            </View>
          )}
          <InkSlipRule />
          <View style={[sl.total as ViewStyle, noPrice && { alignItems: "flex-start" }]}>
            <Text style={[sl.totalWord, empty && { color: tokens.color.textMuted }, noPrice && s.noPriceWord]}>To pay</Text>
            {loading ? <InkPending text={CLEAR4} style={sl.totalFigure as TextStyle} fontSize={28} testID="bill-total" />
              : noPrice ? <Text style={s.noPrice as TextStyle} testID="bill-total">No price yet</Text>
              : <Text style={[sl.totalFigure, empty && { color: tokens.color.textMuted }]} testID="bill-total">{money(pricing.grandTotal)}</Text>}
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
            {error === liveOrder.SIGN_IN_LINE && onSignIn && <InkButton variant="ghost" label="Sign in" onPress={onSignIn} testID="bill-sign-in" />}
          </View>
        )}
        {later && <LaterSlotCard {...later} />}
      </ScrollView>
      )}</ScrollCue>
      {!empty && (
        <>
        {noPrice && (
          <View style={s.failNote as ViewStyle} accessibilityRole="alert" testID="bill-no-price">
            <View style={s.failMark as ViewStyle} importantForAccessibility="no-hide-descendants"><Text style={s.failMarkText as TextStyle}>!</Text></View>
            <Text style={s.failText as TextStyle}>{NO_PRICE}</Text>
          </View>
        )}
        <View style={[s.foot as ViewStyle, { paddingBottom: sheetFoot(Platform.OS, insets.bottom) }]}>
          {/* The total sits near the button; the button says only the action (owner rule M146). */}
          <View style={s.footRow as ViewStyle}><Text style={s.footWords}>To pay at the door</Text>
            {loading ? <InkPending text={CLEAR4} style={s.footTotal as TextStyle} fontSize={16} mix={0.7} testID="bill-foot-total" />
              : <Text style={s.footTotal} testID="bill-foot-total">{noPrice ? "—" : money(pricing.grandTotal)}</Text>}
          </View>
          {/* web: .ui-btn.bar carries the larger shadow; an off button has none (ui.css 948) */}
          <InkButton label={verb} testID="bill-place" disabled={off} style={off ? undefined : { boxShadow: [...tokens.shadow.elev2] }}
            onPress={noPrice ? onRetry : needPhone ? () => phoneRef.current?.focus() : needMap ? onConfirmPlace : onPlace} />
        </View>
        </>
      )}
    </View>
  );
};

type NudgeRun = (input: NudgeWatchInput) => Promise<unknown>;
const liveNudge: NudgeRun = (input) => nudgeWatch(input, {
  readZone: liveBrain.readZoneState, readBooked: liveBrain.readLaterSlotCounts, forecastByHour: null, save: liveBrain.saveNudgeLine, store: appStore(),
});
/** W9 (owner's pick: watch): a live bill with a cart judges the nudge once and keeps its line; nothing is drawn. Fire and forget:
 *  Place order never waits, and a failure is silent. Every cart is for now until the bill offers a later slot (7-S24). */
export function watchNudgeOnBill(live: boolean, kitchen: { id: string; hours: NudgeWatchInput["hours"] } | null, itemCount: number, now: string, run: NudgeRun = liveNudge): boolean {
  if (!live || !kitchen || itemCount === 0) return false;
  void run({ kitchenId: kitchen.id, now, hours: kitchen.hours, cartForNow: true, mode: "watch" }).catch(() => undefined);
  return true;
}

export interface BillScreenProps {
  onBack: () => void;
  onOrderPlaced: () => void;
  onChangeAddress?: () => void;
  kitchenName?: string;
  /** App's name for the customer and the sign-in name (web App.tsx 144, 147). Never the cart's sample address (FND-0176). */
  name: string;
  signInName: string;
  customerPhone?: string;   // the signed-in customer's phone (live), when the address has none
  testID?: string;
}

export const BillScreen: React.FC<BillScreenProps> = ({ onBack, onOrderPlaced, onChangeAddress, kitchenName = "GoServe Central Patna", name, signInName, customerPhone = "", testID }) => {
  const { items, pricing, clearCart, removeItem, address, couponCode, setCouponCode, setActiveOrder } = useCart();
  const saved = startPhone(address.contactPhone, customerPhone);
  const [typed, setTyped] = useState<string | null>(null);   // null: not typed yet (S19c)
  const phone = shownPhone(typed ?? "", saved, typed !== null);
  // Web App.tsx: the methods Admin has on are read when the Bill opens; the pick holds while it stays on, else the first on.
  const [methods, setMethods] = useState<DoorPaymentType[] | null>(null);   // null: the read has not answered yet
  useEffect(() => { let on = true; void apiClient.getDoorMethods().then((m) => { if (on) setMethods(m); }); return () => { on = false; }; }, []);
  const [pick, setDoor] = useState<DoorPaymentType | null>("cash");
  const door: DoorPaymentType | null = methods && pick && methods.includes(pick) ? pick : methods?.[0] ?? null;
  const [note, setNote] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live data (web App.tsx): the server's price (POST /quote) when the Bill opens and when the bag or the code changes; the fee
  // the app loaded shows in the Delivery row until it comes. With the sample data the local price maker stands, as before.
  const live = apiClient.live;
  const bag = JSON.stringify(items.map((i) => [i.menuItemId, i.quantity]));
  const [quote, setQuote] = useState<LiveQuote | null>(null);   // null: asking
  const [fee, setFee] = useState<number | null>(null);
  const asked = useRef(0);
  const keyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const ask = () => {
    const n = ++asked.current;
    setQuote(null);
    void apiClient.quote(items, couponCode).then((q) => {
      if (n !== asked.current) return;
      if (!q.ok && q.error === "coupon_invalid") { setCodeError(codeLine(q.message)); setCouponCode(undefined); return; }   // the next ask goes with no code
      if (!q.ok && q.failure === "server") void liveBrain.noteLostDemand({ code: q.error, stage: "bill", items, kitchenId: apiClient.watchedKitchen(), pin: address.pincode ?? null });   // A1-S24: a refused bill leaves a line
      setQuote(q);
    });
  };
  useEffect(() => { if (live) void apiClient.loadFee().then(setFee); }, [live]);
  useEffect(() => { watchNudgeOnBill(live, apiClient.kitchenHours(), items.length, new Date().toISOString()); }, [live]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (live && items.length > 0) ask(); }, [live, bag, couponCode]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Web App.tsx (story 619, the offers off): the first dish on the Bill that is sold out leaves the bag, and the menu opens with it
  // stamped Sold out. The menu is read when the Bill opens and again after a "sold_out" refusal.
  const [menuRead, setMenuRead] = useState(0);
  useEffect(() => {
    if (!live || items.length === 0) return;
    let on = true;
    void apiClient.getMenu().then((menu) => { const id = firstSoldOut(items, menu); if (on && id) { removeItem(id); onBack(); } }, () => {});
    return () => { on = false; };
  }, [live, menuRead]);   // eslint-disable-line react-hooks/exhaustive-deps

  const apply = (raw: string) => {
    const code = raw.trim().toUpperCase();
    if (live) { setCodeError(null); setCouponCode(code); return; }   // the server says whether it is good (the next quote)
    // Mock only: live builds ask the server quote (above). The local price maker is asked here, so only the codes it knows pass.
    const ok = calculateCartPricing(items, 0, code).discountAmount > 0;
    setCodeError(ok ? null : CODE_INVALID);
    if (ok) setCouponCode(code);
  };

  const place = async () => {
    setSending(true);
    setError(null);
    if (live) {
      try {
        if (!quote?.ok) return;
        const text = [address.houseNumber, address.streetName].filter(Boolean).join(", ");
        const fingerprint = JSON.stringify([bag, text]);   // one key per bag and place: a retry is the same order
        if (keyRef.current?.fingerprint !== fingerprint) keyRef.current = { fingerprint, key: generateUUID() };
        const order = await apiClient.placeLive({ items, address, phone, name: orderName(name, signInName), note, expectedPaise: quote.paise, key: keyRef.current.key, code: couponCode,
          paymentMethod: door === "upi_door" ? "upi_intent" : "cod", pricing: quote.pricing });
        keyRef.current = null;
        setActiveOrder(order);
        clearCart();
        onOrderPlaced();
      } catch (e) {
        if (e instanceof liveOrder.PlaceError) void liveBrain.noteLostDemand({ code: e.code, stage: "place", items, kitchenId: apiClient.watchedKitchen(), pin: address.pincode ?? null });   // A1-S24: a refused order leaves a line
        if (e instanceof liveOrder.PlaceError && e.code === "sold_out") setMenuRead((n) => n + 1);   // story 619: read the menu again; the sold-out dish leaves the bag
        if (e instanceof liveOrder.PriceChanged) { setQuote({ ok: true, pricing: quoteToPricing(e.quote), paise: e.quote.to_pay_paise }); void apiClient.loadFee().then(setFee); }   // story 1775: the Bill shows the new To pay
        if (e instanceof liveOrder.PlaceError && e.code === "point_required") { (onChangeAddress ?? onBack)(); return; }   // story 1528: set the place on the map again
        if (e instanceof liveAuth.SessionEnded) { apiClient.sessionEnded(); return; }   // story 1586: the wall shows; no error line, the bag and the draft stay
        setError(e instanceof Error ? e.message : TRY_LATER);
      } finally {
        setSending(false);
      }
      return;
    }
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
      setError(TRY_LATER); // mock only: the mock client throws no codes. Live builds show placeLine's line per code (web customerLine) above
    } finally {
      setSending(false);
    }
  };

  const point = address.location;
  return (
    <BillView
      testID={testID}
      lines={items.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, price: i.price }))}
      pricing={live && quote?.ok ? quote.pricing : pricing}
      quoted={!live || !!quote?.ok}
      loading={live && quote === null && items.length > 0}
      failure={live && quote && !quote.ok ? quote.failure : null}
      onRetry={ask}
      fee={live ? fee : null}
      kitchenName={apiClient.kitchenName() ?? kitchenName}
      pin={address.pincode}
      address={[address.houseNumber, address.streetName].filter(Boolean).join(", ")}
      confirmed={!!point && Number.isFinite(point.latitude) && Number.isFinite(point.longitude)}
      onChangePlace={onChangeAddress ?? onBack}
      onConfirmPlace={onChangeAddress ?? onBack}
      note={note} onNote={setNote}
      phone={phone} savedPhone={saved} onPhone={setTyped}
      codeError={codeError} onApply={apply} onRemove={() => { setCodeError(null); setCouponCode(undefined); }}
      door={door} methods={methods ?? []} onDoor={setDoor}
      sending={sending} error={error} onSignIn={() => { setError(null); apiClient.sessionEnded(); }}
      onBack={onBack} onPlace={place}
    />
  );
};
