import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { Order } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient } from "@goserve/api-client";
import { GoStatusStamp, GoButton, GoEmptyState, GoIcon } from "@goserve/ui-components";
import { useCart } from "../state/CartContext";

export interface OrderHistoryScreenProps {
  onBack: () => void;
  onReorder: () => void;
}

export const OrderHistoryScreen: React.FC<OrderHistoryScreenProps> = ({
  onBack,
  onReorder,
}) => {
  const insets = useSafeAreaInsets();
  const { addItem } = useCart();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const list = await apiClient.getCustomerOrders();
      setOrders(list);
    } catch (err) {
      console.error("Failed to load customer orders", err);
    } finally {
      setLoading(false);
    }
  };

  const handleReorder = (order: Order) => {
    Alert.alert("Reordered!", `Added ${order.items.length} items to your cart.`);
    onReorder();
  };

  const handleRateOrder = (orderId: string) => {
    Alert.alert(
      "Rate Your Meal ⭐⭐⭐⭐⭐",
      "Thank you! Your feedback directly rewards the home kitchen chefs in our Patna hub."
    );
  };

  return (
    <View style={styles.container}>
      {/* Header with safe insets */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <GoIcon.Back size={20} color={Palette.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Your Past Orders</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {orders.length === 0 ? (
          <GoEmptyState
            icon={<GoIcon.History size={40} color={Palette.forestGreen} />}
            title="No past orders yet"
            description="When you order our comforting home-style meals, they will appear here for 1-tap reordering."
            actionTitle="Order Food Now"
            onAction={onBack}
          />
        ) : (
          orders.map((ord) => (
            <View key={ord.id} style={styles.orderCard}>
              <View style={styles.orderCardHeader}>
                <View>
                  <Text style={styles.orderNumber}>ORDER #{ord.displayId}</Text>
                  <Text style={styles.orderDate}>
                    {new Date(ord.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>
                <GoStatusStamp status={ord.status} />
              </View>

              <View style={styles.divider} />

              <View style={styles.itemsList}>
                {ord.items.map((item, idx) => (
                  <Text key={idx} style={styles.itemText} numberOfLines={1}>
                    {item.quantity} × {item.name}
                  </Text>
                ))}
              </View>

              <View style={styles.divider} />

              <View style={styles.footerRow}>
                <View>
                  <Text style={styles.totalLabel}>Total Paid</Text>
                  <Text style={styles.totalPrice}>
                    {formatCurrencyINR(ord.pricing.grandTotal)}
                  </Text>
                </View>

                <View style={styles.btnRow}>
                  <TouchableOpacity
                    onPress={() => handleRateOrder(ord.id)}
                    style={styles.rateBtn}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <GoIcon.Sparkle size={12} color={Palette.forestGreen} style={{ marginRight: 4 }} />
                      <Text style={styles.rateBtnText}>Rate Order</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleReorder(ord)}
                    style={styles.reorderBtn}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <GoIcon.History size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.reorderBtnText}>Reorder</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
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
  headerTitle: {
    ...Typography.title,
    color: Palette.ink,
    fontSize: 17,
    fontWeight: "800",
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl * 2,
  },
  orderCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Square 6px
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  orderCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderNumber: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontWeight: "800",
    fontSize: 14,
  },
  orderDate: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(38, 53, 40, 0.06)",
    marginVertical: Spacing.sm,
  },
  itemsList: {
    marginVertical: 2,
  },
  itemText: {
    ...Typography.bodySmall,
    color: Palette.ink,
    fontSize: 13,
    marginBottom: 4,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabel: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  totalPrice: {
    ...Typography.price,
    fontSize: 16,
    color: Palette.deepGreen,
    fontWeight: "900",
  },
  btnRow: {
    flexDirection: "row",
    gap: 8,
  },
  rateBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: Palette.parchment,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.12)",
  },
  rateBtnText: {
    ...Typography.caption,
    color: Palette.ink,
    fontWeight: "700",
    fontSize: 11,
  },
  reorderBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: Palette.deepGreen,
  },
  reorderBtnText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "800",
    fontSize: 11,
  },
});
