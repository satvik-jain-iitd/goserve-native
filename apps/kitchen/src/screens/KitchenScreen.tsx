import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { NoteBand, GoIcon } from "@goserve/ui-components";
import { Order, OrderStatus } from "@goserve/domain-models";
import { apiClient, realtimeBus } from "@goserve/api-client";
import { formatRupees, formatTime } from "@goserve/shared-utils";
import { OrderSheet } from "./OrderSheet";
import { KitchenTools } from "./KitchenTools";
import { KitchenGateState } from "./KitchenGate";

export type KitchenTab = "new" | "cooking" | "kitchen";

export interface KitchenScreenProps {
  gate?: KitchenGateState | null;
  testID?: string;
}

/**
 * KitchenScreen: 1:1 Canonical Kitchen Tablet App
 * Source: origin/main:app/src/screens/KitchenScreen.tsx (Boards K3 to K6)
 * - Tab 1: New Tickets (fresh orders awaiting chef decision)
 * - Tab 2: Cooking (active orders with Start & Ready buttons + rider proximity)
 * - Tab 3: Today (daily revenue, 86 dish toggles, rider cash handover ledger)
 */
const getInitialKitchenTab = (): KitchenTab => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "new" || t === "cooking" || t === "kitchen") return t;
  }
  return "new";
};

export const KitchenScreen: React.FC<KitchenScreenProps> = ({
  gate,
  testID = "kitchen-screen",
}) => {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<KitchenTab>(getInitialKitchenTab());
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openedOrder, setOpenedOrder] = useState<Order | null>(null);
  const [currentTime, setCurrentTime] = useState<string>("");

  const refreshOrders = async () => {
    try {
      const allOrders = await apiClient.getCustomerOrders();
      setOrders(allOrders);
    } catch (e) {
      // Offline fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshOrders();

    // Clock update
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
      );
    };
    updateClock();
    const clockTimer = setInterval(updateClock, 30_000);

    // Subscribe to incoming orders via real-time bus
    const unsubNew = realtimeBus.subscribe<Order>("kitchen:new_order", (newOrder) => {
      setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
    });

    const unsubOps = realtimeBus.subscribe<Order>("ops:refresh", (updated) => {
      setOrders((prev) => [updated, ...prev.filter((o) => o.id !== updated.id)]);
    });

    return () => {
      clearInterval(clockTimer);
      unsubNew();
      unsubOps();
    };
  }, []);

  // Filter canonical tickets matching origin/main
  const freshOrders = orders.filter((o) => o.status === "confirmed");
  const cookingOrders = orders.filter(
    (o) => o.status === "kitchen_accepted" || o.status === "preparing"
  );
  const readyOrders = orders.filter((o) => o.status === "ready_for_pickup");
  const doneOrders = orders.filter((o) => o.status === "delivered");
  const totalOnSlips = doneOrders.reduce((sum, o) => sum + (o.pricing?.grandTotal || 0), 0);

  // Accept Order from sheet
  const handleAcceptOrder = async (order: Order) => {
    setBusyId(order.id);
    await apiClient.updateTicketStatus(order.id, "kitchen_accepted");
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: "kitchen_accepted" } : o))
    );
    setBusyId(null);
    setOpenedOrder(null);
    setTab("cooking");
  };

  // Decline Order with reason (#934)
  const handleDeclineOrder = async (order: Order, reason: string): Promise<string | null> => {
    setBusyId(order.id);
    await apiClient.cancelOrder(order.id, reason);
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: "cancelled" } : o))
    );
    setBusyId(null);
    return null;
  };

  // Step from accepted -> preparing -> ready_for_pickup
  const handleStepOrder = async (order: Order) => {
    setBusyId(order.id);
    const nextStatus: OrderStatus =
      order.status === "kitchen_accepted" ? "preparing" : "ready_for_pickup";
    await apiClient.updateTicketStatus(order.id, nextStatus);
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
    );
    setBusyId(null);
  };

  const handleConfirmHandover = (riderName: string, amount: number) => {
    Alert.alert(
      "Confirm Handover",
      `Confirm ${formatRupees(amount)} handed over by ${riderName}? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Confirm", style: "default", onPress: () => {} },
      ]
    );
  };

  // Render individual canonical .ui-ticket docket
  const renderTicketDocket = (o: Order, showActions = false) => {
    const no = o.displayId || o.id.slice(0, 6).toUpperCase();
    const time = formatTime(o.createdAt);
    const isAccepted = o.status === "kitchen_accepted";
    const isPreparing = o.status === "preparing";
    const isReady = o.status === "ready_for_pickup";

    return (
      <View key={o.id} style={styles.ticketCard}>
        <TouchableOpacity
          style={styles.ticketHeadRow}
          onPress={() => setOpenedOrder(o)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`Open ticket ${no}`}
        >
          <Text style={styles.ticketMono}>No. {no} · {time}</Text>
          <View
            style={[
              styles.statusTag,
              isPreparing && styles.statusTagCooking,
              isReady && styles.statusTagReady,
            ]}
          >
            <Text
              style={[
                styles.statusTagText,
                (isPreparing || isReady) && styles.statusTagTextFilled,
              ]}
            >
              {isAccepted ? "ACCEPTED" : isPreparing ? "COOKING" : isReady ? "READY" : "PLACED"}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Lines */}
        <TouchableOpacity
          style={styles.ticketLines}
          onPress={() => setOpenedOrder(o)}
          activeOpacity={0.8}
        >
          {o.items.map((i, idx) => (
            <View key={i.id || idx} style={styles.ticketLineItem}>
              <Text style={styles.ticketLineText}>
                {i.quantity} × {i.name}
              </Text>
            </View>
          ))}
        </TouchableOpacity>

        {/* Customer Special Instructions */}
        {o.address?.landmark ? (
          <NoteBand text={o.address.landmark} />
        ) : null}

        {/* Action Button Row */}
        {showActions && (
          <View style={styles.ticketActions}>
            {isAccepted && (
              <TouchableOpacity
                style={styles.startOutlineButton}
                onPress={() => handleStepOrder(o)}
                disabled={busyId === o.id}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={`Start cooking ${no}`}
              >
                <Text style={styles.startOutlineText}>Start cooking</Text>
              </TouchableOpacity>
            )}

            {isPreparing && (
              <TouchableOpacity
                style={styles.readySolidButton}
                onPress={() => handleStepOrder(o)}
                disabled={busyId === o.id}
                activeOpacity={0.88}
                accessibilityRole="button"
                accessibilityLabel={`Mark ready ${no}`}
              >
                <Text style={styles.readySolidText}>Ready / Pack</Text>
              </TouchableOpacity>
            )}

            {isReady && (
              <View style={styles.riderWaitRow}>
                <Text style={styles.riderWaitText}>
                  {o.riderName ? `${o.riderName} · 2 min away` : "Rider assigned · On the way"}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.screenContainer} testID={testID}>
      <StatusBar style="dark" />

      {/* Sticky Top Header with Kitchen Clock & Status Dot */}
      <View
        style={[
          styles.headerBar,
          { paddingTop: Math.max(insets.top, 16) + 6 },
        ]}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>
            {tab === "new" ? "New" : tab === "cooking" ? "Cooking" : "Today"}
          </Text>
          <Text style={styles.headerMeta}>
            {tab === "new"
              ? `${freshOrders.length ? `${freshOrders.length} new` : "quiet"}`
              : tab === "cooking"
              ? `${cookingOrders.length} on the stove`
              : gate?.name || "Patna Central Kitchen"}
          </Text>
        </View>

        <View style={styles.headerRight}>
          <View style={styles.onlineDot} />
          <Text style={styles.clockText}>{currentTime}</Text>
        </View>
      </View>

      {/* New Order Alert Banner (appears when on other tabs and new orders exist) */}
      {tab !== "new" && freshOrders.length > 0 && (
        <TouchableOpacity
          style={styles.newOrdersBanner}
          onPress={() => setTab("new")}
          activeOpacity={0.88}
        >
          <Text style={styles.newOrdersBannerTitle}>
            {freshOrders.length === 1 ? "1 new order" : `${freshOrders.length} new orders`}
          </Text>
          <Text style={styles.newOrdersBannerAction}>See tickets →</Text>
        </TouchableOpacity>
      )}

      {/* Main Tab Content */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 110 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Tab 1: New Tickets */}
        {tab === "new" && (
          <View>
            {freshOrders.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>No new tickets</Text>
                <Text style={styles.emptySubtitle}>
                  Incoming customer orders will appear here instantly.
                </Text>
                <Text style={styles.todayDoneLine}>
                  Today · {doneOrders.length} done
                </Text>
              </View>
            ) : (
              <View style={styles.ticketsList}>
                {freshOrders.map((o) => renderTicketDocket(o, false))}
              </View>
            )}
          </View>
        )}

        {/* Tab 2: Cooking Queue */}
        {tab === "cooking" && (
          <View>
            {cookingOrders.length === 0 && readyOrders.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>Nothing on the stove</Text>
                <Text style={styles.emptySubtitle}>
                  Accepted tickets come here. Start when the pan is on, Ready when it is packed.
                </Text>
              </View>
            ) : (
              <View style={styles.ticketsList}>
                {cookingOrders.map((o) => renderTicketDocket(o, true))}

                {readyOrders.length > 0 && (
                  <View style={styles.readyGroup}>
                    <Text style={styles.groupSectionHeader}>
                      Ready · Give to the rider ({readyOrders.length})
                    </Text>
                    {readyOrders.map((o) => renderTicketDocket(o, true))}
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* Tab 3: Today & Kitchen Operations */}
        {tab === "kitchen" && (
          <View style={styles.todayContainer}>
            <View style={styles.todaySummaryCard}>
              <Text style={styles.todayDoneLine}>
                Today · {doneOrders.length} completed · {formatRupees(totalOnSlips)} revenue
              </Text>
            </View>

            {/* Master Kitchen Open Switch */}
            <View style={styles.settingRow}>
              <View style={styles.settingTextCol}>
                <Text style={styles.settingLabel}>Open for orders</Text>
                <Text style={styles.settingSubtext}>
                  {gate?.open ? "Kitchen active · Accepting orders" : "Closed · Customers see closed"}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.switchTrack, gate?.open && styles.switchTrackOn]}
                onPress={gate?.flipOpen}
                activeOpacity={0.8}
              >
                <View style={[styles.switchThumb, gate?.open && styles.switchThumbOn]} />
              </TouchableOpacity>
            </View>

            {/* 86 Dish Stock Management */}
            <View style={styles.toolsGroup}>
              <Text style={styles.groupSectionHeader}>Dishes & Stock</Text>
              <KitchenTools kitchenId={gate?.kitchenId || "kit-patna-1"} />
            </View>

            {/* Cash from Riders Settlement Ledger (#229) */}
            <View style={styles.toolsGroup}>
              <Text style={styles.groupSectionHeader}>Cash from riders</Text>
              <View style={styles.riderLedgerRow}>
                <View style={styles.riderLedgerInfo}>
                  <Text style={styles.riderLedgerName}>Rider Rahul</Text>
                  <Text style={styles.riderLedgerSub}>₹640 in hand · ₹0 handed over</Text>
                </View>
                <TouchableOpacity
                  style={styles.handoverButton}
                  onPress={() => handleConfirmHandover("Rider Rahul", 640)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.handoverButtonText}>Confirm handover</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Canonical Bottom Tab Bar (New, Cooking, Today) */}
      <View
        style={[
          styles.bottomTabBar,
          { paddingBottom: Math.max(insets.bottom, 12) + 4 },
        ]}
      >
        <TouchableOpacity
          style={[styles.tabButton, tab === "new" && styles.tabButtonActive]}
          onPress={() => setTab("new")}
          activeOpacity={0.75}
          accessibilityRole="tab"
          accessibilityLabel="New orders tab"
        >
          <View style={styles.tabIconBadgeRow}>
            <GoIcon.Lightning size={18} color={tab === "new" ? Palette.forestGreen : Palette.textMuted} />
            {freshOrders.length > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{freshOrders.length}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.tabLabel, tab === "new" && styles.tabLabelActive]}>
            New
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, tab === "cooking" && styles.tabButtonActive]}
          onPress={() => setTab("cooking")}
          activeOpacity={0.75}
          accessibilityRole="tab"
          accessibilityLabel="Cooking tab"
        >
          <View style={styles.tabIconBadgeRow}>
            <GoIcon.Clock size={18} color={tab === "cooking" ? Palette.forestGreen : Palette.textMuted} />
            {cookingOrders.length > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{cookingOrders.length}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.tabLabel, tab === "cooking" && styles.tabLabelActive]}>
            Cooking
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, tab === "kitchen" && styles.tabButtonActive]}
          onPress={() => setTab("kitchen")}
          activeOpacity={0.75}
          accessibilityRole="tab"
          accessibilityLabel="Today kitchen tab"
        >
          <GoIcon.Chef size={18} color={tab === "kitchen" ? Palette.forestGreen : Palette.textMuted} />
          <Text style={[styles.tabLabel, tab === "kitchen" && styles.tabLabelActive]}>
            Today
          </Text>
        </TouchableOpacity>
      </View>

      {/* Slide-Up Order Decision Sheet */}
      <OrderSheet
        order={openedOrder}
        visible={!!openedOrder && openedOrder.status === "confirmed"}
        busy={busyId === openedOrder?.id}
        onAccept={handleAcceptOrder}
        onDecline={handleDeclineOrder}
        onClose={() => setOpenedOrder(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  headerBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(38, 53, 40, 0.12)",
    backgroundColor: Palette.cream,
  },
  headerLeft: {
    gap: 2,
  },
  headerTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.ink,
  },
  headerMeta: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.textMuted,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#16A34A",
  },
  clockText: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    fontWeight: "700",
    color: Palette.ink,
  },
  newOrdersBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Palette.forestGreen,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  newOrdersBannerTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  newOrdersBannerAction: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 20,
    fontWeight: "700",
    color: Palette.ink,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.textMuted,
    textAlign: "center",
    maxWidth: 280,
    lineHeight: 20,
    marginBottom: 16,
  },
  todayDoneLine: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.textMuted,
  },
  ticketsList: {
    gap: 12,
  },
  ticketCard: {
    backgroundColor: "#FDFCFA",
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    borderRadius: Radius.sm, // 6px square corners
    padding: 12,
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  ticketHeadRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  ticketMono: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    fontWeight: "700",
    color: Palette.ink,
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    borderRadius: 3,
    backgroundColor: "transparent",
  },
  statusTagCooking: {
    backgroundColor: "#FEF3C7",
    borderColor: "#F59E0B",
  },
  statusTagReady: {
    backgroundColor: "#DCFCE7",
    borderColor: "#16A34A",
  },
  statusTagText: {
    fontFamily: FontFamilies.display,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    color: Palette.textMuted,
  },
  statusTagTextFilled: {
    color: Palette.ink,
  },
  ticketLines: {
    gap: 4,
    marginVertical: 4,
  },
  ticketLineItem: {
    flexDirection: "row",
  },
  ticketLineText: {
    fontFamily: FontFamilies.display,
    fontSize: 16,
    fontWeight: "700",
    color: Palette.ink,
  },
  ticketActions: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#E2E6DC",
    paddingTop: 10,
  },
  startOutlineButton: {
    width: "100%",
    height: 44,
    borderWidth: 1.5,
    borderColor: Palette.forestGreen,
    borderRadius: Radius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  startOutlineText: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  readySolidButton: {
    width: "100%",
    height: 44,
    backgroundColor: Palette.forestGreen,
    borderRadius: Radius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  readySolidText: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  riderWaitRow: {
    paddingVertical: 6,
    alignItems: "center",
  },
  riderWaitText: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    fontWeight: "600",
    color: Palette.forestGreen,
  },
  readyGroup: {
    marginTop: 16,
    gap: 12,
  },
  groupSectionHeader: {
    fontFamily: FontFamilies.display,
    fontSize: 16,
    fontWeight: "700",
    color: Palette.ink,
    marginBottom: 6,
  },
  todayContainer: {
    gap: 16,
  },
  todaySummaryCard: {
    backgroundColor: "#FDFCFA",
    borderWidth: 1,
    borderColor: "#D2D6CC",
    borderRadius: Radius.sm,
    padding: 12,
  },
  settingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FDFCFA",
    borderWidth: 1,
    borderColor: "#D2D6CC",
    borderRadius: Radius.sm,
    padding: 14,
  },
  settingTextCol: {
    flex: 1,
    gap: 2,
  },
  settingLabel: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "700",
    color: Palette.ink,
  },
  settingSubtext: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
  },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#D2D6CC",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  switchTrackOn: {
    backgroundColor: Palette.forestGreen,
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
  },
  switchThumbOn: {
    alignSelf: "flex-end",
  },
  toolsGroup: {
    marginTop: 8,
  },
  riderLedgerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FDFCFA",
    borderWidth: 1,
    borderColor: "#D2D6CC",
    borderRadius: Radius.sm,
    padding: 12,
  },
  riderLedgerInfo: {
    gap: 2,
  },
  riderLedgerName: {
    fontFamily: FontFamilies.display,
    fontSize: 14,
    fontWeight: "700",
    color: Palette.ink,
  },
  riderLedgerSub: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
  },
  handoverButton: {
    borderWidth: 1.5,
    borderColor: Palette.forestGreen,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  handoverButtonText: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  bottomTabBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    backgroundColor: Palette.cream,
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.12)",
    paddingTop: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  tabButtonActive: {
    opacity: 1,
  },
  tabIconBadgeRow: {
    position: "relative",
  },
  tabBadge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: "#BA1A1A",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  tabBadgeText: {
    fontFamily: FontFamilies.mono,
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  tabLabel: {
    fontFamily: FontFamilies.display,
    fontSize: 12,
    fontWeight: "600",
    color: Palette.textMuted,
  },
  tabLabelActive: {
    color: Palette.forestGreen,
    fontWeight: "700",
  },
});
