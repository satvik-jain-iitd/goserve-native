import React from "react";
import { View, Text, StyleSheet, ViewStyle, StyleProp, Platform } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { OrderItem, PricingBreakdown } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { TornTop } from "./TornTop";

export interface GoPaperSlipProps {
  items: OrderItem[];
  pricing: PricingBreakdown;
  orderNumber?: string;
  orderTimestamp?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const GoPaperSlip: React.FC<GoPaperSlipProps> = ({
  items,
  pricing,
  orderNumber,
  orderTimestamp,
  style,
  testID,
}) => {
  return (
    <View style={[styles.slipContainer, style]} testID={testID}>
      {/* Signature Torn Top Perforated Sawtooth (origin/main:app/src/ui/index.tsx) */}
      <TornTop style={styles.tornTop} fillColor={Palette.surface} strokeColor="rgba(38, 53, 40, 0.15)" />

      <View style={styles.slipBody}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.brandTitle}>GOSERVE MEAL BILL</Text>
          {orderNumber && <Text style={styles.orderIdText}>{orderNumber}</Text>}
          {orderTimestamp && <Text style={styles.timestampText}>{orderTimestamp}</Text>}
        </View>

        <View style={styles.solidDivider} />

        {/* Itemized List */}
        <View style={styles.itemsSection}>
          {items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemLeft}>
                <View
                  style={[
                    styles.vegDot,
                    { backgroundColor: item.isVeg ? Palette.vegGreen : Palette.nonVegBrown },
                  ]}
                />
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name} <Text style={styles.itemQty}>× {item.quantity}</Text>
                </Text>
              </View>
              <Text style={styles.itemPrice}>
                {formatCurrencyINR(item.totalItemPrice)}
              </Text>
            </View>
          ))}
        </View>

        {/* Dashed line */}
        <View style={styles.dashedDivider} />

        {/* Breakdown fees */}
        <View style={styles.breakdownSection}>
          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>Item Total</Text>
            <Text style={styles.feeValue}>{formatCurrencyINR(pricing.itemTotal)}</Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>Delivery Fee</Text>
            {pricing.deliveryFee === 0 ? (
              <Text style={styles.freeText}>FREE</Text>
            ) : (
              <Text style={styles.feeValue}>{formatCurrencyINR(pricing.deliveryFee)}</Text>
            )}
          </View>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>Packaging Fee</Text>
            <Text style={styles.feeValue}>{formatCurrencyINR(pricing.packagingFee)}</Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>Platform Fee</Text>
            <Text style={styles.feeValue}>{formatCurrencyINR(pricing.platformFee)}</Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>Govt. Taxes (GST 5%)</Text>
            <Text style={styles.feeValue}>{formatCurrencyINR(pricing.gstAmount)}</Text>
          </View>

          {pricing.discountAmount > 0 && (
            <View style={styles.feeRow}>
              <Text style={styles.discountLabel}>
                Discount {pricing.appliedCoupon ? `(${pricing.appliedCoupon})` : ""}
              </Text>
              <Text style={styles.discountValue}>
                -{formatCurrencyINR(pricing.discountAmount)}
              </Text>
            </View>
          )}

          {pricing.tipAmount > 0 && (
            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Rider Tip</Text>
              <Text style={styles.feeValue}>{formatCurrencyINR(pricing.tipAmount)}</Text>
            </View>
          )}
        </View>

        {/* Perforated divider before total */}
        <View style={styles.dashedDivider} />

        {/* Grand Total */}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>TO PAY</Text>
          <Text style={styles.totalValue}>{formatCurrencyINR(pricing.grandTotal)}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  slipContainer: {
    position: "relative",
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: "rgba(38, 53, 40, 0.12)",
    borderBottomLeftRadius: Radius.sm,
    borderBottomRightRadius: Radius.sm,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    marginTop: 18,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  tornTop: {
    position: "absolute",
    top: -9.5,
    left: -1,
    right: -1,
    height: 10,
    ...(Platform.OS === "web" ? ({ width: "calc(100% + 2px)" } as any) : { width: undefined }),
  },
  slipBody: {
    padding: Spacing.md,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  brandTitle: {
    ...Typography.caption,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.5,
    color: Palette.deepGreen,
  },
  orderIdText: {
    ...Typography.price,
    fontSize: 13,
    color: Palette.ink,
    marginTop: 2,
    fontWeight: "700",
  },
  timestampText: {
    ...Typography.caption,
    fontSize: 11,
    color: Palette.muted,
    marginTop: 2,
  },
  solidDivider: {
    height: 1,
    backgroundColor: "rgba(38, 53, 40, 0.12)",
    marginVertical: Spacing.xs,
  },
  dashedDivider: {
    height: 1,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.18)",
    borderStyle: "dashed",
    marginVertical: Spacing.sm,
  },
  itemsSection: {
    marginVertical: Spacing.xs,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  itemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: Spacing.sm,
  },
  vegDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  itemName: {
    ...Typography.bodyMedium,
    fontSize: 13,
    color: Palette.ink,
    flex: 1,
  },
  itemQty: {
    fontWeight: "700",
    color: Palette.deepGreen,
  },
  itemPrice: {
    ...Typography.price,
    fontSize: 13,
    color: Palette.ink,
    fontWeight: "600",
  },
  breakdownSection: {
    marginVertical: 2,
  },
  feeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  feeLabel: {
    ...Typography.bodySmall,
    color: Palette.muted,
    fontSize: 12,
  },
  feeValue: {
    ...Typography.price,
    color: Palette.ink,
    fontSize: 12,
    fontWeight: "600",
  },
  freeText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 0.5,
  },
  discountLabel: {
    ...Typography.bodySmall,
    color: Palette.deepGreen,
    fontSize: 12,
    fontWeight: "600",
  },
  discountValue: {
    ...Typography.price,
    color: Palette.deepGreen,
    fontSize: 12,
    fontWeight: "700",
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  totalLabel: {
    ...Typography.bodyMedium,
    fontSize: 15,
    fontWeight: "900",
    color: Palette.ink,
    letterSpacing: 0.5,
  },
  totalValue: {
    ...Typography.price,
    fontSize: 18,
    fontWeight: "900",
    color: Palette.deepGreen,
  },
});
