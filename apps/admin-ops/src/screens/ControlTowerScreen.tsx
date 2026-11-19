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
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { HubMetrics, SLABreachAlert, Order } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient, realtimeBus } from "@goserve/api-client";
import { GoStatusStamp, GoIcon } from "@goserve/ui-components";
import { SLARadarCard } from "../components/SLARadarCard";
import { PincodeManagerModal } from "../components/PincodeManagerModal";

export const ControlTowerScreen: React.FC = () => {
  const [metrics, setMetrics] = useState<HubMetrics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showPincodeModal, setShowPincodeModal] = useState(false);

  const mockSlaAlerts: SLABreachAlert[] = [
    {
      orderId: "ord-breach-1",
      displayId: "GS-4829",
      elapsedMinutes: 14,
      targetMinutes: 18,
      stage: "rider_transit",
      assignedRider: "Ramesh Singh",
      severity: "warning",
      flaggedAt: new Date().toISOString(),
    },
  ];

  useEffect(() => {
    loadData();

    const unsubOps = realtimeBus.subscribe("ops:refresh", () => {
      loadData();
    });
    const unsubNew = realtimeBus.subscribe("kitchen:new_order", () => {
      loadData();
    });
    const unsubQueue = realtimeBus.subscribe("kitchen:queue_changed", () => {
      loadData();
    });

    return () => {
      unsubOps();
      unsubNew();
      unsubQueue();
    };
  }, []);

  const loadData = async () => {
    const m = await apiClient.getHubMetrics();
    const ords = await apiClient.getCustomerOrders();
    setMetrics(m);
    setOrders(ords);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.hubTitle}>GOSERVE CONTROL TOWER</Text>
          <Text style={styles.hubSub}>Laxmi Nagar Hub #1 · Live Operations</Text>
        </View>

        <TouchableOpacity
          onPress={() => setShowPincodeModal(true)}
          style={styles.pincodeBtn}
        >
          <GoIcon.Pin size={14} color={Palette.forestGreen} />
          <Text style={styles.pincodeBtnText}> Geofence</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Hub Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>REVENUE TODAY</Text>
            <Text style={styles.metricValuePrimary}>
              {formatCurrencyINR(metrics?.revenueTodayINR || 16420)}
            </Text>
            <Text style={styles.metricSub}>{metrics?.totalOrdersToday || 84} orders</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>AVG SLA TIME</Text>
            <Text style={styles.metricValue}>
              {metrics?.averageSlaMinutes || 13.8} <Text style={styles.unitText}>mins</Text>
            </Text>
            <Text style={styles.metricSub}>Promise: 18 mins max</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>ACTIVE RIDERS</Text>
            <Text style={styles.metricValue}>{metrics?.activeRidersCount || 8}</Text>
            <Text style={styles.metricSub}>All within 2.5km</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>KITCHEN CREW</Text>
            <Text style={styles.metricValue}>{metrics?.onlineKitchenStaffCount || 4}</Text>
            <Text style={styles.metricSub}>3 stations active</Text>
          </View>
        </View>

        {/* 18-minute SLA Breach Radar */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>18-MIN SLA BREACH RADAR</Text>
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>REALTIME</Text>
          </View>
        </View>

        {mockSlaAlerts.map((alert) => (
          <SLARadarCard key={alert.orderId} alert={alert} />
        ))}

        {/* Live Active Orders Stream */}
        <View style={[styles.sectionHeader, { marginTop: Spacing.md }]}>
          <Text style={styles.sectionTitle}>ACTIVE ORDERS STREAM</Text>
          <Text style={styles.orderCountBadge}>{orders.length} ACTIVE</Text>
        </View>

        {orders.map((ord) => (
          <View key={ord.id} style={styles.orderRowCard}>
            <View style={styles.orderRowTop}>
              <View>
                <Text style={styles.orderIdText}>#{ord.displayId}</Text>
                <Text style={styles.customerNameText}>{ord.customerName} · {ord.address.streetName}</Text>
              </View>
              <GoStatusStamp status={ord.status} />
            </View>

            <View style={styles.divider} />

            <View style={styles.orderRowBottom}>
              <Text style={styles.itemsSummary}>
                {ord.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
              </Text>
              <Text style={styles.orderPriceText}>
                {formatCurrencyINR(ord.pricing.grandTotal)}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Pincode Geofence Modal */}
      <PincodeManagerModal
        visible={showPincodeModal}
        onClose={() => setShowPincodeModal(false)}
      />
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
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Palette.cream,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  hubTitle: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "900",
    letterSpacing: 1,
    fontSize: 12,
  },
  hubSub: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 15,
    fontWeight: "800",
    marginTop: 1,
  },
  pincodeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  pincodeBtnText: {
    ...Typography.caption,
    color: Palette.ink,
    fontSize: 12,
    fontWeight: "800",
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: Spacing.md,
  },
  metricCard: {
    width: "48.5%",
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  metricLabel: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  metricValuePrimary: {
    ...Typography.price,
    color: Palette.deepGreen,
    fontSize: 18,
    fontWeight: "900",
    marginVertical: 2,
  },
  metricValue: {
    ...Typography.price,
    color: Palette.ink,
    fontSize: 18,
    fontWeight: "900",
    marginVertical: 2,
  },
  unitText: {
    fontSize: 12,
    fontWeight: "600",
  },
  metricSub: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.error,
    marginRight: 4,
  },
  liveText: {
    ...Typography.caption,
    color: Palette.error,
    fontSize: 9,
    fontWeight: "900",
  },
  orderCountBadge: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontSize: 10,
    fontWeight: "800",
  },
  orderRowCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  orderRowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderIdText: {
    ...Typography.price,
    fontSize: 14,
    fontWeight: "800",
    color: Palette.ink,
  },
  customerNameText: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
    marginVertical: Spacing.xs,
  },
  orderRowBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemsSummary: {
    ...Typography.caption,
    color: Palette.ink,
    fontSize: 11,
    flex: 1,
    marginRight: 8,
  },
  orderPriceText: {
    ...Typography.price,
    color: Palette.deepGreen,
    fontSize: 13,
    fontWeight: "800",
  },
});
