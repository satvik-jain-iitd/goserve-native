// The slip of the Bill: port of the .ui-slip section of web origin/main:app/src/screens/BillScreen.tsx (ac13c7ab).
// Torn at the top only. Kitchen · pin, one row per dish, the fees, a rule, "To pay", "+ Add more". An empty bill says so on the slip.
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { TornTop } from "@goserve/ui-components";

export interface BillLineItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface PaperBillDocketProps {
  kitchenName: string;
  pin?: string | null;
  items: BillLineItem[];
  deliveryFee: number;
  packagingFee?: number;
  platformFee?: number;
  taxAmount?: number;
  discount?: number;
  couponCode?: string;
  total: number;
  onBack: () => void; // "+ Add more" and "See the menu" both go back to the menu, as on web
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// Web prints the rows without the rupee sign; only "To pay" carries it.
const plain = (rupees: number) => formatCurrencyINR(rupees).replace("₹", "");

export const PaperBillDocket: React.FC<PaperBillDocketProps> = ({
  kitchenName, pin, items, deliveryFee, packagingFee = 0, platformFee = 0, taxAmount = 0, discount = 0, couponCode, total, onBack, style, testID = "paper-bill-docket",
}) => {
  const empty = items.length === 0;
  const row = (label: string, value: string) => (
    <View key={label} style={s.row}><Text style={s.rowText}>{label}</Text><Text style={[s.rowText, s.mono]}>{value}</Text></View>
  );
  return (
    <View style={[s.slip, style]} testID={testID} accessibilityLabel={empty ? "Empty bill" : "Items"}>
      <TornTop style={s.torn} fillColor={Palette.paper} strokeColor={Palette.hairline} />
      <View style={s.body}>
        <Text style={s.head}>{[kitchenName, pin].filter(Boolean).join(" · ")}</Text>
        {empty ? (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>Nothing on it yet</Text>
            <Text style={s.meta}>Add a dish from the menu.</Text>
            <TouchableOpacity style={s.btn} onPress={onBack} accessibilityRole="button"><Text style={s.btnText}>See the menu</Text></TouchableOpacity>
          </View>
        ) : (
          <View style={s.lines}>
            {items.map((l) => (
              <View key={l.id} style={s.row}><Text style={[s.rowText, s.name]}>{l.quantity} × {l.name}</Text><Text style={[s.rowText, s.mono]}>{plain(l.price * l.quantity)}</Text></View>
            ))}
            {row("Delivery", deliveryFee > 0 ? plain(deliveryFee) : "Free")}
            {packagingFee > 0 && row("Packaging", plain(packagingFee))}
            {/* ponytail: web has no platform fee; native's price maker (packages/validation) adds one, so it is listed: what is counted is listed. Drop the row when the fee goes. */}
            {platformFee > 0 && row("Platform fee", plain(platformFee))}
            {taxAmount > 0 && row("Tax", plain(taxAmount))}
            {discount > 0 && row(couponCode ? `Discount · ${couponCode}` : "Discount", `−${plain(discount)}`)}
          </View>
        )}
        <View style={s.rule} />
        <View style={s.row}>
          <Text style={[s.toPay, empty && s.muted]}>To pay</Text>
          <Text style={[s.toPay, s.mono, empty && s.muted]} testID="bill-total">{formatCurrencyINR(total)}</Text>
        </View>
        {!empty && (
          <TouchableOpacity style={s.ghost} onPress={onBack} accessibilityRole="button"><Text style={s.ghostText}>+ Add more</Text></TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  slip: { backgroundColor: Palette.paper, borderWidth: 1, borderTopWidth: 0, borderColor: Palette.hairline, borderBottomLeftRadius: Radius.sm, borderBottomRightRadius: Radius.sm, marginTop: Spacing.lg },
  torn: { position: "absolute", top: -10, left: -1, right: -1 },
  body: { padding: Spacing.base },
  head: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.muted, marginBottom: Spacing.md },
  lines: { gap: Spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: Spacing.md },
  rowText: { ...Typography.body, color: Palette.ink },
  name: { flex: 1 },
  mono: { fontFamily: FontFamilies.mono },
  rule: { borderTopWidth: 1, borderStyle: "dashed", borderColor: Palette.outlineVariant, marginVertical: Spacing.md },
  toPay: { ...Typography.titleMedium, color: Palette.ink },
  muted: { color: Palette.muted },
  empty: { alignItems: "center", gap: Spacing.sm, paddingVertical: Spacing.base },
  emptyTitle: { ...Typography.titleMedium, color: Palette.ink },
  meta: { ...Typography.bodySmall, color: Palette.muted },
  btn: { marginTop: Spacing.sm, backgroundColor: Palette.forestGreen, borderRadius: Radius.sm, paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg },
  btnText: { ...Typography.bodyMedium, color: Palette.onPrimary },
  ghost: { marginTop: Spacing.md, borderWidth: 1, borderColor: Palette.forestGreen, borderRadius: Radius.sm, minHeight: 44, alignItems: "center", justifyContent: "center" },
  ghostText: { ...Typography.bodyMedium, color: Palette.forestGreen },
});
