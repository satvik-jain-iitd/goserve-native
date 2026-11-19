import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface OrderAgainProps {
  orderId?: string;
  itemsSummary?: string;
  totalAmount?: number;
  onReorder?: () => void;
}

export const OrderAgain: React.FC<OrderAgainProps> = ({
  orderId = "GS-4829",
  itemsSummary = "1× Shahi Paneer Special Thali, 2× Tawa Roti",
  totalAmount = 156,
  onReorder,
}) => (
  <View style={styles.container}>
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.kitchenBadge}>
          <GoIcon.Lightning size={12} color={Palette.forestGreen} style={{ marginRight: 4 }} />
          <Text style={styles.kitchenBadgeText}>KITCHEN #1 REPEAT</Text>
        </View>
        <Text style={styles.orderIdText}>{orderId}</Text>
      </View>

      <Text style={styles.title}>Enjoyed your hot meal?</Text>
      <Text style={styles.itemsSummary} numberOfLines={2}>
        {itemsSummary}
      </Text>

      <View style={styles.footerRow}>
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>TOTAL AMOUNT</Text>
          <Text style={styles.priceValue}>₹{totalAmount}</Text>
        </View>

        <TouchableOpacity
          style={styles.reorderBtn}
          onPress={onReorder}
          activeOpacity={0.85}
        >
          <Text style={styles.reorderBtnText}>Repeat Order ›</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.xs,
  },
  card: {
    padding: Spacing.md,
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Owner mandate: square 6px
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  kitchenBadge: {
    backgroundColor: "#EEF5E6",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs, // Square 4px
  },
  kitchenBadgeText: {
    fontFamily: FontFamilies.mono,
    fontSize: 9,
    fontWeight: "700",
    color: Palette.forestGreen,
    letterSpacing: 0.5,
  },
  orderIdText: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
    fontWeight: "600",
  },
  title: {
    fontFamily: FontFamilies.display,
    fontSize: 16,
    fontWeight: "700",
    color: Palette.ink,
    marginBottom: 4,
  },
  itemsSummary: {
    fontFamily: FontFamilies.body,
    fontSize: 12.5,
    color: Palette.textMuted,
    marginBottom: 12,
    lineHeight: 17,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.06)",
  },
  priceContainer: {
    justifyContent: "center",
  },
  priceLabel: {
    fontFamily: FontFamilies.mono,
    fontSize: 8.5,
    color: Palette.textMuted,
    letterSpacing: 0.5,
  },
  priceValue: {
    fontFamily: FontFamilies.mono,
    fontSize: 18,
    fontWeight: "800",
    color: Palette.ink,
  },
  reorderBtn: {
    backgroundColor: Palette.forestGreen,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: Radius.sm, // Owner mandate: square 6px
    alignItems: "center",
    justifyContent: "center",
  },
  reorderBtnText: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
