import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Linking,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon, NoteBand } from "@goserve/ui-components";
import { Order, OrderStatus } from "@goserve/domain-models";
import { apiClient, realtimeBus } from "@goserve/api-client";
import { formatRupees, formatTime } from "@goserve/shared-utils";

export interface AdminOrdersProps {
  onCount?: (live: number, total: number) => void;
  openOrderId?: string | null;
  onOpenOrder?: (id: string | null) => void;
  testID?: string;
}

const STATUS_TAG: Partial<Record<OrderStatus, { label: string; bg: string; color: string }>> = {
  confirmed: { label: "Placed", bg: "#FEF3C7", color: "#92400E" },
  kitchen_accepted: { label: "Accepted", bg: "#FEF3C7", color: "#92400E" },
  preparing: { label: "Cooking", bg: "#FEF3C7", color: "#92400E" },
  ready_for_pickup: { label: "Ready", bg: "#DEF7EC", color: "#03543F" },
  out_for_delivery: { label: "Out", bg: "#E1EFFE", color: "#1E429F" },
  delivered: { label: "Delivered", bg: "#DEF7EC", color: "#03543F" },
  cancelled: { label: "Cancelled", bg: "#FDE8E8", color: "#9B1C1C" },
};

/**
 * AdminOrders: 1:1 Canonical Admin Orders List & Docket View
 * Source: origin/main:app/src/screens/AdminOrders.tsx (Boards A3, A4)
 * Live stream of all city orders, SLA status chips, and single ticket docket.
 */
export const AdminOrders: React.FC<AdminOrdersProps> = ({
  onCount,
  openOrderId: initialOpenId = null,
  onOpenOrder,
  testID = "admin-orders",
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(initialOpenId);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadOrders = async () => {
    try {
      const all = await apiClient.getCustomerOrders();
      setOrders(all);
      const live = all.filter((o) => o.status !== "delivered" && o.status !== "cancelled");
      onCount?.(live.length, all.length);
    } catch {
      setError("Could not load the orders. Try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();

    const unsub = realtimeBus.subscribe<any>("ops:refresh", () => {
      loadOrders();
    });
    return () => unsub();
  }, []);

  const handleSelectOrder = (id: string | null) => {
    setOpenId(id);
    onOpenOrder?.(id);
    setCancelling(false);
    setReason("");
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!reason.trim()) {
      setError("Give a reason for the cancel.");
      return;
    }
    setBusy(true);
    try {
      await apiClient.cancelOrder(orderId, reason.trim());
      setCancelling(false);
      setReason("");
      await loadOrders();
    } catch {
      setError("Could not cancel order.");
    } finally {
      setBusy(false);
    }
  };

  const activeOpened = openId ? orders.find((o) => o.id === openId) : null;

  if (activeOpened) {
    /* Board A4: Single Order Detail Docket */
    const canCancel =
      activeOpened.status === "confirmed" || activeOpened.status === "kitchen_accepted";
    const statusMeta = STATUS_TAG[activeOpened.status] || {
      label: activeOpened.status,
      bg: Palette.borderMuted,
      color: Palette.forestGreen,
    };

    return (
      <View style={styles.container} testID={testID}>
        <View style={styles.detailHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => handleSelectOrder(null)}
            accessibilityRole="button"
            accessibilityLabel="Back to orders"
          >
            <GoIcon.Back size={22} color={Palette.forestGreen} />
          </TouchableOpacity>
          <Text style={styles.detailTitle}>
            No. {activeOpened.displayId || activeOpened.id.slice(0, 6).toUpperCase()}
          </Text>
          <View style={[styles.statusChip, { backgroundColor: statusMeta.bg }]}>
            <Text style={[styles.statusChipText, { color: statusMeta.color }]}>
              {statusMeta.label}
            </Text>
          </View>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
          {/* Customer & Call Row */}
          <View style={styles.detailCard}>
            <View style={styles.cardHeaderRow}>
              <View>
                <Text style={styles.customerName}>
                  {activeOpened.customerName || "Customer"}
                </Text>
                <Text style={styles.customerPhone}>
                  {activeOpened.customerPhone || "+91 98110 12345"}
                </Text>
              </View>
              {activeOpened.customerPhone ? (
                <TouchableOpacity
                  style={styles.callIconBtn}
                  onPress={() => Linking.openURL(`tel:${activeOpened.customerPhone}`)}
                  accessibilityRole="button"
                  accessibilityLabel="Call Customer"
                >
                  <GoIcon.Phone size={18} color={Palette.forestGreen} />
                </TouchableOpacity>
              ) : null}
            </View>

            <Text style={styles.addressLine}>
              {activeOpened.address.streetName || activeOpened.address.houseNumber}
              {activeOpened.address.landmark ? `, ${activeOpened.address.landmark}` : ""}
            </Text>

            {activeOpened.address.landmark ? (
              <NoteBand text={activeOpened.address.landmark} label="Note" />
            ) : null}
          </View>

          {/* Ticket Items */}
          <View style={styles.detailCard}>
            <Text style={styles.sectionHeader}>Order Items</Text>
            {activeOpened.items.map((item, idx) => (
              <View key={item.id || idx} style={styles.itemLine}>
                <Text style={styles.itemQtyName}>{item.quantity} × {item.name}</Text>
                <Text style={styles.itemPrice}>
                  {formatRupees(item.totalItemPrice * 100)}
                </Text>
              </View>
            ))}

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Grand Total</Text>
              <Text style={styles.totalPrice}>
                {formatRupees((activeOpened.pricing?.grandTotal || 0) * 100)}
              </Text>
            </View>
          </View>

          {/* Cancel Order Section */}
          {canCancel ? (
            <View style={styles.cancelSection}>
              {!cancelling ? (
                <TouchableOpacity
                  style={styles.cancelOutlineBtn}
                  onPress={() => setCancelling(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel this order"
                >
                  <Text style={styles.cancelOutlineText}>Cancel this order</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.cancelBox}>
                  <Text style={styles.cancelBoxTitle}>Cancel Order with Reason</Text>
                  <TextInput
                    style={styles.reasonInput}
                    placeholder="Why is this order being cancelled?"
                    placeholderTextColor={Palette.textMuted}
                    value={reason}
                    onChangeText={setReason}
                    accessibilityLabel="Cancellation Reason"
                  />
                  {error ? <Text style={styles.errorText}>{error}</Text> : null}
                  <View style={styles.cancelActs}>
                    <TouchableOpacity
                      style={styles.confirmCancelBtn}
                      onPress={() => handleCancelOrder(activeOpened.id)}
                      disabled={busy}
                    >
                      {busy ? (
                        <ActivityIndicator size="small" color={Palette.white} />
                      ) : (
                        <Text style={styles.confirmCancelText}>Confirm Cancel</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.cancelDismissBtn}
                      onPress={() => setCancelling(false)}
                    >
                      <Text style={styles.cancelDismissText}>Back</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  /* Board A3: All Today Orders List */
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentInner} testID={testID}>
      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>No orders today yet</Text>
        </View>
      ) : (
        orders.map((o) => {
          const statusMeta = STATUS_TAG[o.status] || {
            label: o.status,
            bg: Palette.borderMuted,
            color: Palette.forestGreen,
          };

          return (
            <TouchableOpacity
              key={o.id}
              style={styles.orderRow}
              onPress={() => handleSelectOrder(o.id)}
              accessibilityRole="button"
              accessibilityLabel={`Open order ${o.displayId || o.id}`}
            >
              <View style={styles.orderMain}>
                <Text style={styles.orderHead}>
                  No. {o.displayId || o.id.slice(0, 6).toUpperCase()} · {formatTime(o.createdAt)}
                </Text>
                <Text style={styles.orderCustomer}>{o.customerName || "Customer"}</Text>
                <Text style={styles.orderSub}>
                  Central Hub · {formatRupees((o.pricing?.grandTotal || 0) * 100)}
                </Text>
              </View>
              <View style={[styles.statusChip, { backgroundColor: statusMeta.bg }]}>
                <Text style={[styles.statusChipText, { color: statusMeta.color }]}>
                  {statusMeta.label}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.night.background,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Palette.cream,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderMuted,
  },
  backBtn: {
    padding: 4,
  },
  detailTitle: {
    fontFamily: FontFamilies.serif,
    fontSize: 18,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  statusChip: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
  },
  statusChipText: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    fontWeight: "700",
  },
  detailCard: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.borderMuted,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  customerName: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 18,
    color: Palette.forestGreen,
  },
  customerPhone: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    color: Palette.textMuted,
  },
  callIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  addressLine: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 14,
    color: Palette.textMuted,
    lineHeight: 20,
    marginTop: 4,
    marginBottom: Spacing.sm,
  },
  sectionHeader: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: Palette.forestGreen,
    marginBottom: Spacing.sm,
  },
  itemLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderMuted,
  },
  itemQtyName: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 14,
    color: Palette.forestGreen,
  },
  itemPrice: {
    fontFamily: FontFamilies.mono,
    fontSize: 14,
    color: Palette.textMuted,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.md,
  },
  totalLabel: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: Palette.forestGreen,
  },
  totalPrice: {
    fontFamily: FontFamilies.mono,
    fontSize: 18,
    fontWeight: "800",
    color: Palette.forestGreen,
  },
  cancelSection: {
    marginTop: Spacing.md,
  },
  cancelOutlineBtn: {
    borderWidth: 1.5,
    borderColor: "#F98080",
    borderRadius: Radius.sm,
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelOutlineText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 15,
    color: "#E02424",
  },
  cancelBox: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: "#F98080",
  },
  cancelBoxTitle: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: "#9B1C1C",
    marginBottom: Spacing.sm,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: Palette.borderMuted,
    borderRadius: Radius.sm,
    padding: 10,
    fontFamily: FontFamilies.sansMedium,
    fontSize: 14,
    color: Palette.forestGreen,
    marginBottom: Spacing.sm,
    backgroundColor: Palette.white,
  },
  errorText: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: "#9B1C1C",
    marginBottom: Spacing.sm,
  },
  cancelActs: {
    flexDirection: "row",
    gap: 10,
  },
  confirmCancelBtn: {
    flex: 1,
    backgroundColor: "#E02424",
    borderRadius: Radius.sm,
    paddingVertical: 12,
    alignItems: "center",
  },
  confirmCancelText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.white,
  },
  cancelDismissBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  cancelDismissText: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 14,
    color: Palette.textMuted,
  },
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.borderMuted,
  },
  orderMain: {
    flex: 1,
    paddingRight: Spacing.md,
  },
  orderHead: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    color: Palette.textMuted,
    marginBottom: 2,
  },
  orderCustomer: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: Palette.forestGreen,
    marginBottom: 2,
  },
  orderSub: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    color: Palette.textMuted,
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyTitle: {
    fontFamily: FontFamilies.serif,
    fontSize: 18,
    color: Palette.cream,
  },
});
