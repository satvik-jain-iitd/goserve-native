import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
  Platform,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { TornTop } from "@goserve/ui-components";

export interface BillLineItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  isVeg?: boolean;
}

export interface PaperBillDocketProps {
  kitchenName?: string;
  pin?: string | null;
  items: BillLineItem[];
  itemTotal: number;
  deliveryFee: number;
  packagingFee?: number;
  discount?: number;
  taxAmount?: number;
  total: number;
  onAddMore?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * PaperBillDocket — Torn-Top Paper Bill matching origin/main:app/src/screens/BillScreen.tsx
 * Features the signature 25-teeth TornTop, header, itemized receipt, dashed rules, and total.
 */
export const PaperBillDocket: React.FC<PaperBillDocketProps> = ({
  kitchenName = "GoServe Laxmi Nagar Kitchen",
  pin = "110092",
  items = [],
  itemTotal,
  deliveryFee,
  packagingFee = 15,
  discount = 0,
  taxAmount = 0,
  total,
  onAddMore,
  style,
  testID = "paper-bill-docket",
}) => {
  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* Torn Top Perforated Sawtooth */}
      <TornTop style={styles.tornTop} fillColor={Palette.surface} strokeColor="rgba(38, 53, 40, 0.15)" />

      {/* Slip Body */}
      <View style={styles.body}>
        {/* Kitchen & PIN Header */}
        <View style={styles.head}>
          <Text style={styles.headText}>{kitchenName}</Text>
          {pin && <Text style={styles.headText}>{pin}</Text>}
        </View>

        {/* Itemized Lines */}
        <View style={styles.itemsBlock}>
          {items.map((line) => (
            <View key={line.id} style={styles.itemRow}>
              <View style={styles.itemLeft}>
                <View
                  style={[
                    styles.vegDot,
                    { backgroundColor: line.isVeg !== false ? Palette.vegGreen : Palette.nonVegBrown },
                  ]}
                />
                <Text style={styles.itemName} numberOfLines={1}>
                  {line.quantity > 1 && (
                    <Text style={styles.itemQuantity}>{line.quantity} × </Text>
                  )}
                  {line.name}
                </Text>
              </View>
              <Text style={styles.itemPrice}>
                {formatCurrencyINR(line.price * line.quantity)}
              </Text>
            </View>
          ))}
        </View>

        {/* Dashed Rule */}
        <View style={styles.dashedRule} />

        {/* Subtotal & Breakdown Lines */}
        <View style={styles.breakdownBlock}>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Item total</Text>
            <Text style={styles.breakdownValue}>{formatCurrencyINR(itemTotal)}</Text>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Delivery fee</Text>
            {deliveryFee === 0 ? (
              <Text style={styles.freeText}>FREE</Text>
            ) : (
              <Text style={styles.breakdownValue}>{formatCurrencyINR(deliveryFee)}</Text>
            )}
          </View>

          {packagingFee > 0 && (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Packaging charge</Text>
              <Text style={styles.breakdownValue}>{formatCurrencyINR(packagingFee)}</Text>
            </View>
          )}

          {discount > 0 && (
            <View style={styles.breakdownRow}>
              <Text style={[styles.breakdownLabel, { color: Palette.primary }]}>
                Discount
              </Text>
              <Text style={[styles.breakdownValue, { color: Palette.primary }]}>
                -{formatCurrencyINR(discount)}
              </Text>
            </View>
          )}

          {taxAmount > 0 && (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Taxes & GST (5%)</Text>
              <Text style={styles.breakdownValue}>{formatCurrencyINR(taxAmount)}</Text>
            </View>
          )}
        </View>

        {/* Dashed Rule */}
        <View style={styles.dashedRule} />

        {/* Total Row */}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatCurrencyINR(total)}</Text>
        </View>

        {/* + Add more button matching origin/main:app/src/screens/BillScreen.tsx */}
        {onAddMore && (
          <TouchableOpacity
            onPress={onAddMore}
            style={styles.addMoreBtn}
            accessibilityLabel="Add more dishes"
          >
            <Text style={styles.addMoreText}>+ Add more</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "relative",
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.15)",
    borderTopWidth: 0,
    borderRadius: Radius.sm,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    marginTop: 18,
    ...Platform.select({
      web: {
        boxShadow: "0 4px 14px rgba(38, 53, 40, 0.08)",
      },
      default: {
        shadowColor: Palette.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
      },
    }),
  },
  tornTop: {
    position: "absolute",
    top: -9.5,
    left: -1,
    right: -1,
    height: 10,
    ...(Platform.OS === "web" ? ({ width: "calc(100% + 2px)" } as any) : { width: undefined }),
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 18,
  },
  head: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(38, 53, 40, 0.08)",
    marginBottom: 12,
  },
  headText: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 12,
    fontWeight: "700",
    color: Palette.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  itemsBlock: {
    gap: 10,
    marginVertical: 4,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },
  vegDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  itemName: {
    ...Typography.body,
    fontSize: 14,
    color: Palette.ink,
    fontWeight: "500",
  },
  itemQuantity: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "700",
    color: Palette.deepGreen,
  },
  itemPrice: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 14,
    color: Palette.ink,
    fontWeight: "600",
  },
  dashedRule: {
    height: 1,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.15)",
    borderStyle: "dashed",
    marginVertical: 14,
  },
  breakdownBlock: {
    gap: 8,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  breakdownLabel: {
    fontSize: 13,
    color: Palette.muted,
    fontWeight: "400",
  },
  breakdownValue: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 13,
    color: Palette.ink,
    fontWeight: "500",
  },
  freeText: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 13,
    color: Palette.primary,
    fontWeight: "700",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingTop: 2,
  },
  totalLabel: {
    ...Typography.title,
    fontSize: 18,
    fontWeight: "800",
    color: Palette.ink,
    letterSpacing: 0.2,
  },
  totalValue: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 22,
    fontWeight: "800",
    color: Palette.deepGreen,
  },
  addMoreBtn: {
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.2)",
    borderRadius: Radius.sm,
    paddingVertical: 10,
    alignItems: "center",
    marginTop: 14,
    backgroundColor: Palette.cream,
  },
  addMoreText: {
    fontSize: 14,
    fontWeight: "700",
    color: Palette.deepGreen,
  },
});
