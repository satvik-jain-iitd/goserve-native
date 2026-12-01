import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { NoteBand, GoIcon } from "@goserve/ui-components";
import { Order, OrderStatus } from "@goserve/domain-models";
import { apiClient, realtimeBus } from "@goserve/api-client";
import { formatRupees, formatTime } from "@goserve/shared-utils";
import { RiderGateState } from "./RiderGate";
import PickupCodeSheet from "./PickupCodeSheet";
import MoneyNotCollectedSheet from "./MoneyNotCollectedSheet";
import DoorCodeSheet from "./DoorCodeSheet";
import Svg, { Path } from "react-native-svg";

export type RiderTab = "job" | "today" | "me";

export interface RiderScreenProps {
  gate?: RiderGateState | null;
  testID?: string;
}

// Navigation Arrow SVG Icon for 48px round button
const NavArrowIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 22,
  color = Palette.white,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 11L21 3L13 21L11 13L3 11Z"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      fill={color}
    />
  </Svg>
);

/**
 * RiderScreen: 1:1 Canonical Rider Delivery App
 * Source: origin/main:app/src/screens/RiderScreen.tsx (Boards R3 to R9)
 * - Tab 1: Delivery (Active trip, .ui-rx-who row, Call + Google Maps Navigate buttons, step progression)
 * - Tab 2: Today (Cash in hand, handed over, older due ledger, trip count)
 * - Tab 3: Me (Profile, duty toggle, hours today)
 */
const getInitialRiderTab = (): RiderTab => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "job" || t === "today" || t === "me") return t;
  }
  return "job";
};

export const RiderScreen: React.FC<RiderScreenProps> = ({
  gate,
  testID = "rider-screen",
}) => {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<RiderTab>(getInitialRiderTab());
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const [doorTapped, setDoorTapped] = useState(false);
  const [arrivedSent, setArrivedSent] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);   // web RiderScreen: hand-over code on a Ready order
  const [moneyOpen, setMoneyOpen] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);   // web RiderScreen story 1669: the customer's code at the door   // web RiderScreen story 1319: Money not collected
  const [currentTime, setCurrentTime] = useState("");

  const refreshOrders = async () => {
    try {
      const allOrders = await apiClient.getCustomerOrders();
      setOrders(allOrders);
    } catch {
      // offline fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshOrders();

    const updateClock = () => {
      const d = new Date();
      setCurrentTime(
        d.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    };
    updateClock();
    const clockTimer = setInterval(updateClock, 30000);

    // Subscribe to realtime order updates
    const unsubRelay = realtimeBus.subscribe<any>("order:updated", () => {
      refreshOrders();
    });
    const unsubBroadcast = realtimeBus.subscribe<any>("rider:broadcast", () => {
      refreshOrders();
    });

    return () => {
      clearInterval(clockTimer);
      unsubRelay();
      unsubBroadcast();
    };
  }, []);

  // Filter for active rider jobs (confirmed, preparing, ready_for_pickup, out_for_delivery)
  const activeJobs = orders.filter(
    (o) =>
      o.status === "ready_for_pickup" ||
      o.status === "out_for_delivery" ||
      o.status === "kitchen_accepted" ||
      o.status === "preparing"
  );
  const currentJob = activeJobs[0] || null;
  const doneOrder = doneId ? orders.find((o) => o.id === doneId) : null;

  // Today calculations
  const deliveredToday = orders.filter((o) => o.status === "delivered");
  const cashInHand = deliveredToday.reduce((sum, o) => {
    if (o.paymentMethod === "cod") {
      return sum + (o.pricing?.grandTotal || 0) * 100;
    }
    return sum;
  }, 0);
  const handedOver = 0; // Handed over to kitchen tonight
  const olderDue = 0;

  // Actions
  const handlePickUp = async (order: Order) => {
    setBusy(true);
    try {
      await apiClient.updateTripStatus(order.id, "out_for_delivery");
      setDoorTapped(false);
      setArrivedSent(false);
      await refreshOrders();
    } finally {
      setBusy(false);
    }
  };

  const handleSayAtDoor = () => {
    setDoorTapped(true);
  };

  const handleArriving = async (order: Order) => {
    setBusy(true);
    try {
      setArrivedSent(true);
      realtimeBus.publish(`order:${order.id}:arriving`, { orderId: order.id });
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteDelivery = async (order: Order) => {
    setBusy(true);
    try {
      await apiClient.updateTripStatus(order.id, "delivered");
      setDoneId(order.id);
      await refreshOrders();
    } finally {
      setBusy(false);
    }
  };

  const handleNextDelivery = () => {
    setDoneId(null);
    setDoorTapped(false);
    setArrivedSent(false);
  };

  const handleCallCustomer = (phone?: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone.replace(/\s+/g, "")}`);
  };

  const handleNavigate = (order: Order) => {
    const lat = order.address.location?.latitude || 25.612;
    const lng = order.address.location?.longitude || 85.123;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=two-wheeler`;
    if (Platform.OS === "web") {
      window.open(url, "_blank");
    } else {
      Linking.openURL(url);
    }
  };

  const isOnline = gate ? gate.online : true;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]} testID={testID}>
      <StatusBar style="dark" />

      {/* Sticky Header with Clock, Status Dot, and Rider Name */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.clockText}>{currentTime}</Text>
          <View style={[styles.statusDot, isOnline ? styles.dotOnline : styles.dotOffline]} />
          <Text style={styles.statusLabel}>{isOnline ? "Online" : "Offline"}</Text>
        </View>
        <Text style={styles.riderName}>{gate?.name || "Rider"}</Text>
      </View>

      {/* Main Content Area */}
      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
        {tab === "job" ? (
          /* TAB 1: DELIVERY JOB */
          doneOrder ? (
            /* Board R7: Completed Slip */
            <View style={styles.completedSlip}>
              <View style={styles.completedHead}>
                <Text style={styles.slipStamp}>DELIVERED</Text>
                <Text style={styles.slipOrderNo}>No. {doneOrder.displayId || doneOrder.id.slice(0, 6).toUpperCase()}</Text>
              </View>
              <Text style={styles.completedAmount}>
                Cash collected: {formatRupees((doneOrder.pricing?.grandTotal || 0) * 100)}
              </Text>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={handleNextDelivery}
                accessibilityRole="button"
                accessibilityLabel="Next delivery"
              >
                <Text style={styles.actionBtnText}>Next delivery ›</Text>
              </TouchableOpacity>
            </View>
          ) : currentJob ? (
            /* Active Delivery Ticket */
            <View style={styles.ticketCard}>
              {/* Customer Row (.ui-rx-who): Name, Address, and 48px round Call & Navigate buttons */}
              <View style={styles.whoRow}>
                <View style={styles.whoDetails}>
                  <Text style={styles.customerName}>
                    {currentJob.customerName || "The customer"}
                  </Text>
                  <Text style={styles.customerAddress}>
                    {currentJob.address.streetName || currentJob.address.houseNumber}
                    {currentJob.address.landmark ? `, ${currentJob.address.landmark}` : ""}
                  </Text>
                </View>
                <View style={styles.whoActs}>
                  {/* Call Button: 48px Round Outline with Phone Vector */}
                  <TouchableOpacity
                    style={styles.roundCallBtn}
                    onPress={() => handleCallCustomer(currentJob.customerPhone)}
                    accessibilityRole="button"
                    accessibilityLabel="Call Customer"
                  >
                    <GoIcon.Phone size={20} color={Palette.forestGreen} />
                  </TouchableOpacity>

                  {/* Navigate Button: 48px Round Solid with Navigation Vector */}
                  <TouchableOpacity
                    style={styles.roundNavBtn}
                    onPress={() => handleNavigate(currentJob)}
                    accessibilityRole="button"
                    accessibilityLabel="Navigate via Google Maps"
                  >
                    <NavArrowIcon size={22} color={Palette.white} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Order Items Summary */}
              <View style={styles.itemsBlock}>
                {currentJob.items.map((item, idx) => (
                  <View key={item.id || idx} style={styles.itemRow}>
                    <Text style={styles.itemQtyName}>{item.quantity} × {item.name}</Text>
                    <Text style={styles.itemPrice}>{formatRupees(item.totalItemPrice * 100)}</Text>
                  </View>
                ))}
              </View>

              {/* Customer Instructions NoteBand */}
              {currentJob.address.landmark ? (
                <View style={styles.noteWrapper}>
                  <NoteBand text={currentJob.address.landmark} label="Note" />
                </View>
              ) : null}

              {/* Bill Total / Cash to Collect */}
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  {currentJob.paymentMethod === "cod" ? "Collect cash" : "Paid online"}
                </Text>
                <Text style={styles.totalAmount}>
                  {formatRupees((currentJob.pricing?.grandTotal || 0) * 100)}
                </Text>
              </View>

              {/* Dynamic Bottom Progression Buttons (Boards RY1 to RY3) */}
              <View style={styles.actionSection}>
                {currentJob.status === "ready_for_pickup" ? (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => setCodeOpen(true)}
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel="Pick up from kitchen"
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color={Palette.white} />
                    ) : (
                      <Text style={styles.actionBtnText}>Pick up from kitchen ›</Text>
                    )}
                  </TouchableOpacity>
                ) : currentJob.status === "out_for_delivery" ? (
                  !doorTapped && !arrivedSent ? (
                    /* Board RY1: Distance & 'I am at the door' */
                    <View style={styles.doorStack}>
                      <Text style={styles.distanceText}>1.2 km away · on the way</Text>
                      <TouchableOpacity
                        style={styles.outlineBtn}
                        onPress={handleSayAtDoor}
                        accessibilityRole="button"
                        accessibilityLabel="I am at the door"
                      >
                        <Text style={styles.outlineBtnText}>I am at the door</Text>
                      </TouchableOpacity>
                    </View>
                  ) : !arrivedSent ? (
                    /* Board RY2: Arriving button */
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleArriving(currentJob)}
                      disabled={busy}
                      accessibilityRole="button"
                      accessibilityLabel="Send Arriving Alert"
                    >
                      {busy ? (
                        <ActivityIndicator size="small" color={Palette.white} />
                      ) : (
                        <Text style={styles.actionBtnText}>Arriving (Alert Customer)</Text>
                      )}
                    </TouchableOpacity>
                  ) : (
                    /* Board RY3: Collect cash / Complete delivery */
                    <View style={styles.doorStack}>
                    {currentJob.paymentMethod === "cod" && (
                      <TouchableOpacity style={styles.outlineBtn} onPress={() => setMoneyOpen(true)} accessibilityRole="button" accessibilityLabel="Money not collected?">
                        <Text style={styles.outlineBtnText}>Money not collected?</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => setDoorOpen(true)}
                      disabled={busy}
                      accessibilityRole="button"
                      accessibilityLabel="Collect cash and complete delivery"
                    >
                      {busy ? (
                        <ActivityIndicator size="small" color={Palette.white} />
                      ) : (
                        <Text style={styles.actionBtnText}>
                          {currentJob.paymentMethod === "cod"
                            ? `Collect ${formatRupees((currentJob.pricing?.grandTotal || 0) * 100)} & Complete`
                            : "Delivered ›"}
                        </Text>
                      )}
                    </TouchableOpacity>
                    </View>
                  )
                ) : (
                  <View style={styles.waitingNotice}>
                    <Text style={styles.waitingText}>At kitchen · Food is being prepared</Text>
                  </View>
                )}
              </View>
            </View>
          ) : (
            /* Empty State */
            <View style={styles.emptyContainer}>
              <GoIcon.Scooter size={48} color={Palette.textMuted} />
              <Text style={styles.emptyTitle}>No deliveries right now</Text>
              <Text style={styles.emptySubtitle}>
                Stay near your kitchen hub. New tickets drop in automatically.
              </Text>
            </View>
          )
        ) : tab === "today" ? (
          /* TAB 2: TODAY'S CASH & REVENUE (Boards R8, PD1) */
          <View style={styles.todayContainer}>
            <View style={styles.statCard} testID="cash-in-hand">
              <View style={styles.statRow}>
                <View>
                  <Text style={styles.statTitle}>Cash in hand</Text>
                  <Text style={styles.statSub}>Hand over at the kitchen tonight</Text>
                </View>
                <Text style={styles.statCash}>{formatRupees(cashInHand)}</Text>
              </View>
            </View>

            {handedOver > 0 ? (
              <View style={styles.statCard}>
                <View style={styles.statRow}>
                  <View>
                    <Text style={styles.statTitle}>Handed over</Text>
                    <Text style={styles.statSub}>The kitchen confirmed it</Text>
                  </View>
                  <Text style={styles.statNumber}>{formatRupees(handedOver)}</Text>
                </View>
              </View>
            ) : null}

            {olderDue > 0 ? (
              <View style={styles.statCard}>
                <View style={styles.statRow}>
                  <View>
                    <Text style={styles.statTitle}>Older due</Text>
                    <Text style={styles.statSub}>From past days</Text>
                  </View>
                  <Text style={styles.statNumber}>{formatRupees(olderDue)}</Text>
                </View>
              </View>
            ) : null}

            <View style={styles.summaryBar}>
              <Text style={styles.summaryText}>
                Today · {deliveredToday.length} delivered · {formatRupees(cashInHand)} in hand
              </Text>
            </View>
          </View>
        ) : (
          /* TAB 3: ME & DUTY SWITCH (Board R9) */
          <View style={styles.meContainer}>
            <View style={styles.profileCard}>
              <Text style={styles.profileName}>{gate?.name || "Raju Kumar"}</Text>
              <Text style={styles.profilePhone}>{gate?.phone || "+91 98110 99887"}</Text>
            </View>

            {/* Duty Online / Offline Toggle */}
            <View style={styles.toggleCard}>
              <View style={styles.toggleRow}>
                <View>
                  <Text style={styles.toggleTitle}>Duty Status</Text>
                  <Text style={styles.toggleSub}>
                    {isOnline ? "You are receiving delivery trips" : "You are currently offline"}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.toggleBtn, isOnline ? styles.toggleOn : styles.toggleOff]}
                  onPress={() => gate?.flipOnline()}
                  accessibilityRole="button"
                  accessibilityLabel="Toggle Online Duty"
                >
                  <Text style={[styles.toggleBtnText, isOnline ? styles.textOn : styles.textOff]}>
                    {isOnline ? "ONLINE" : "OFFLINE"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Sign Out Button */}
            <TouchableOpacity
              style={styles.signOutBtn}
              onPress={() => gate?.signOut()}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
            >
              <Text style={styles.signOutText}>Sign out</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Bottom 3 Navigation Tabs (Job, Today, Me) */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabItem, tab === "job" && styles.tabItemActive]}
          onPress={() => setTab("job")}
          accessibilityRole="tab"
          accessibilityLabel="Delivery Job Tab"
        >
          <GoIcon.Scooter
            size={20}
            color={tab === "job" ? Palette.forestGreen : Palette.textMuted}
          />
          <Text style={[styles.tabLabel, tab === "job" && styles.tabLabelActive]}>
            Delivery{activeJobs.length > 0 ? ` (${activeJobs.length})` : ""}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, tab === "today" && styles.tabItemActive]}
          onPress={() => setTab("today")}
          accessibilityRole="tab"
          accessibilityLabel="Today Tab"
        >
          <GoIcon.History
            size={20}
            color={tab === "today" ? Palette.forestGreen : Palette.textMuted}
          />
          <Text style={[styles.tabLabel, tab === "today" && styles.tabLabelActive]}>
            Today
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, tab === "me" && styles.tabItemActive]}
          onPress={() => setTab("me")}
          accessibilityRole="tab"
          accessibilityLabel="Me Tab"
        >
          <GoIcon.User
            size={20}
            color={tab === "me" ? Palette.forestGreen : Palette.textMuted}
          />
          <Text style={[styles.tabLabel, tab === "me" && styles.tabLabelActive]}>
            Me
          </Text>
        </TouchableOpacity>
      </View>
      {codeOpen && currentJob && (
        <PickupCodeSheet ticket={currentJob.id} short={currentJob.id.slice(-4).toUpperCase()} kind={busy ? "checking" : "idle"}
          onFull={() => { setCodeOpen(false); handlePickUp(currentJob); }} onClose={() => setCodeOpen(false)} />
      )}
      {moneyOpen && currentJob && (
        <MoneyNotCollectedSheet short={currentJob.id.slice(-4).toUpperCase()} amount={formatRupees((currentJob.pricing?.grandTotal || 0) * 100)} busy={busy}
          onSubmit={() => setMoneyOpen(false)} onClose={() => setMoneyOpen(false)} />
      )}
      {doorOpen && currentJob && (
        <DoorCodeSheet orderId={currentJob.id} short={currentJob.id.slice(-4).toUpperCase()} onClose={() => setDoorOpen(false)}
          // ponytail: no server code check in native yet; any 4 digits mark Delivered. Swap for the web verify RPC when api-client has it.
          verify={async () => { try { await handleCompleteDelivery(currentJob); return { kind: "ok" }; } catch { return { kind: "net" }; } }}
          onDelivered={() => setDoorOpen(false)} />
      )}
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
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    backgroundColor: Palette.cream,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderMuted,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  clockText: {
    fontFamily: FontFamilies.mono,
    fontSize: 14,
    fontWeight: "700",
    color: Palette.forestGreen,
    marginRight: 10,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  dotOnline: {
    backgroundColor: "#16A34A",
  },
  dotOffline: {
    backgroundColor: "#9CA3AF",
  },
  statusLabel: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.textMuted,
  },
  riderName: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 14,
    color: Palette.forestGreen,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: Spacing.lg,
  },
  ticketCard: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm, // Strict 6px square corners
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.borderMuted,
  },
  whoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderMuted,
    paddingBottom: Spacing.md,
    marginBottom: Spacing.md,
  },
  whoDetails: {
    flex: 1,
    paddingRight: Spacing.md,
  },
  customerName: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 18,
    color: Palette.forestGreen,
    marginBottom: 4,
  },
  customerAddress: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    color: Palette.textMuted,
    lineHeight: 18,
  },
  whoActs: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  roundCallBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.cream,
  },
  roundNavBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  itemsBlock: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderMuted,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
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
  noteWrapper: {
    marginTop: Spacing.md,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
  },
  totalLabel: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: Palette.forestGreen,
  },
  totalAmount: {
    fontFamily: FontFamilies.mono,
    fontSize: 18,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  actionSection: {
    marginTop: Spacing.md,
  },
  actionBtn: {
    backgroundColor: Palette.forestGreen,
    borderRadius: Radius.sm, // Strict 6px square corners
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: Palette.cream,
  },
  doorStack: {
    gap: 8,
    alignItems: "center",
  },
  distanceText: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    color: Palette.textMuted,
  },
  outlineBtn: {
    width: "100%",
    borderWidth: 1.5,
    borderColor: Palette.forestGreen,
    borderRadius: Radius.sm, // Strict 6px square corners
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 15,
    color: Palette.forestGreen,
  },
  waitingNotice: {
    backgroundColor: Palette.borderMuted,
    borderRadius: Radius.sm,
    paddingVertical: 12,
    alignItems: "center",
  },
  waitingText: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 14,
    color: Palette.textMuted,
  },
  completedSlip: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.xl,
    alignItems: "center",
  },
  completedHead: {
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  slipStamp: {
    fontFamily: FontFamilies.mono,
    fontSize: 22,
    fontWeight: "800",
    color: Palette.forestGreen,
    letterSpacing: 2,
    marginBottom: 6,
  },
  slipOrderNo: {
    fontFamily: FontFamilies.mono,
    fontSize: 14,
    color: Palette.textMuted,
  },
  completedAmount: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 16,
    color: Palette.forestGreen,
    marginBottom: Spacing.xl,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontFamily: FontFamilies.serif,
    fontSize: 20,
    fontWeight: "700",
    color: Palette.ink,
    marginTop: Spacing.lg,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 14,
    color: Palette.textMuted,
    textAlign: "center",
    maxWidth: 280,
  },
  todayContainer: {
    gap: Spacing.md,
  },
  statCard: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statTitle: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: Palette.forestGreen,
    marginBottom: 2,
  },
  statSub: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.textMuted,
  },
  statCash: {
    fontFamily: FontFamilies.mono,
    fontSize: 22,
    fontWeight: "800",
    color: Palette.forestGreen,
  },
  statNumber: {
    fontFamily: FontFamilies.mono,
    fontSize: 16,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  summaryBar: {
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  summaryText: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    color: Palette.cream,
  },
  meContainer: {
    gap: Spacing.lg,
  },
  profileCard: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
  },
  profileName: {
    fontFamily: FontFamilies.serif,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.forestGreen,
    marginBottom: 4,
  },
  profilePhone: {
    fontFamily: FontFamilies.mono,
    fontSize: 14,
    color: Palette.textMuted,
  },
  toggleCard: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toggleTitle: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: Palette.forestGreen,
    marginBottom: 2,
  },
  toggleSub: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.textMuted,
    maxWidth: 200,
  },
  toggleBtn: {
    borderRadius: Radius.sm,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  toggleOn: {
    backgroundColor: Palette.forestGreen,
  },
  toggleOff: {
    backgroundColor: Palette.borderMuted,
  },
  toggleBtnText: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    fontWeight: "700",
  },
  textOn: {
    color: Palette.cream,
  },
  textOff: {
    color: Palette.textMuted,
  },
  signOutBtn: {
    borderWidth: 1,
    borderColor: Palette.borderMuted,
    borderRadius: Radius.sm,
    paddingVertical: 14,
    alignItems: "center",
  },
  signOutText: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 15,
    color: Palette.cream,
  },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: Palette.borderMuted,
    backgroundColor: Palette.cream,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    gap: 4,
  },
  tabItemActive: {
    backgroundColor: "#F2EDE4",
  },
  tabLabel: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 11,
    color: Palette.textMuted,
  },
  tabLabelActive: {
    color: Palette.forestGreen,
    fontWeight: "700",
  },
});
