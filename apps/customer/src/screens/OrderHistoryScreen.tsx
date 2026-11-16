import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { Order } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient } from "@goserve/api-client";
import { GoStatusStamp, GoButton, GoEmptyState } from "@goserve/ui-components";
import { useCart } from "../state/CartContext";

export interface OrderHistoryScreenProps {
  onBack: () => void;
  onReorder: () => void;
}

export const OrderHistoryScreen: React.FC<OrderHistoryScreenProps> = ({
  onBack,
  onReorder,
}) => {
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
    // Add items from this order to current cart
    const menu = apiClient.getMenu();
    // Simulate re-adding
    Alert.alert("Reordered!", `Added ${order.items.length} items to your cart.`);
    onReorder();
  };

  const handleRateOrder = (orderId: string) => {
    Alert.alert("Rate Your Meal", "Thank you! Your feedback helps our home kitchen maintain top quality.");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Your Past Orders</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {orders.length === 0 ? (
          <GoEmptyState
            emoji="📜"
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
                  <Text style={styles.orderIdText}>#{ord.displayId}</Text>
                  <Text style={styles.orderDateText}>
                    {new Date(ord.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </Text>
                </View>
                <GoStatusStamp status={ord.status} />
              </View>

              <View style={styles.divider} />

              {/* Items summary */}
              <View style={styles.itemsSummaryCol}>
                {ord.items.map((item) => (
                  <Text key={item.id} style={styles.itemRowText} numberOfLines={1}>
                    • {item.name} <Text style={styles.qtyText}>× {item.quantity}</Text>
                  </Text>
                ))}
              </View>

              <View style={styles.divider} />

              {/* Footer */}
              <View style={styles.cardFooter}>
                <View>
                  <Text style={styles.totalLabel}>TOTAL PAID</Text>
                  <Text style={styles.totalPriceText}>
                    {formatCurrencyINR(ord.pricing.grandTotal)}
                  </Text>
                </View>

                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    onPress={() => handleRateOrder(ord.id)}
                    style={styles.rateBtn}
                  >
                    <Text style={styles.rateBtnText}>Rate Meal</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleReorder(ord)}
                    style={styles.reorderBtn}
                  >
                    <Text style={styles.reorderBtnText}>🔄 Reorder</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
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
  headerTitle: {
    ...Typography.titleMedium,
    color: Palette.ink,
    fontSize: 18,
    fontWeight: "800",
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  orderCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    shadowColor: Palette.black,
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
  orderIdText: {
    ...Typography.price,
    fontSize: 15,
    fontWeight: "800",
    color: Palette.ink,
  },
  orderDateText: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
    marginVertical: Spacing.sm,
  },
  itemsSummaryCol: {
    gap: 4,
  },
  itemRowText: {
    ...Typography.bodyMedium,
    fontSize: 13,
    color: Palette.ink,
  },
  qtyText: {
    fontWeight: "700",
    color: Palette.deepGreen,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  totalLabel: {
    ...Typography.caption,
    fontSize: 10,
    color: Palette.muted,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  totalPriceText: {
    ...Typography.price,
    fontSize: 16,
    color: Palette.ink,
    fontWeight: "900",
  },
  actionButtonsRow: {
    flexDirection: "row",
    gap: 8,
  },
  rateBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.md,
    backgroundColor: Palette.parchment,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  rateBtnText: {
    ...Typography.caption,
    color: Palette.ink,
    fontWeight: "700",
    fontSize: 12,
  },
  reorderBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.md,
    backgroundColor: Palette.deepGreen,
  },
  reorderBtnText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "800",
    fontSize: 12,
  },
});
