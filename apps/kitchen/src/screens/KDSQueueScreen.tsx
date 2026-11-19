import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { KDSTicket, OrderStatus } from "@goserve/domain-models";
import { apiClient, realtimeBus } from "@goserve/api-client";
import { GoEmptyState, GoIcon } from "@goserve/ui-components";
import { KDSOrderTicket } from "../components/KDSOrderTicket";
import { Inventory86Modal } from "../components/Inventory86Modal";
import { KDSColumn } from "../types";

export const KDSQueueScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<KDSColumn>("incoming");
  const [tickets, setTickets] = useState<KDSTicket[]>([]);
  const [isKitchenOpen, setIsKitchenOpen] = useState(true);
  const [show86Modal, setShow86Modal] = useState(false);

  useEffect(() => {
    loadTickets();

    // Subscribe to realtime order events from customer app
    const unsubNew = realtimeBus.subscribe("kitchen:new_order", () => {
      loadTickets();
    });
    const unsubQueue = realtimeBus.subscribe("kitchen:queue_changed", () => {
      loadTickets();
    });

    return () => {
      unsubNew();
      unsubQueue();
    };
  }, []);

  const loadTickets = async () => {
    const list = await apiClient.getKitchenTickets();
    setTickets(list);
  };

  const handleAdvanceStatus = async (orderId: string, nextStatus: OrderStatus) => {
    await apiClient.updateTicketStatus(orderId, nextStatus);
    await loadTickets();
  };

  // Filter tickets by column
  const incomingTickets = tickets.filter(
    (t) => t.status === "confirmed" || t.status === "kitchen_accepted"
  );
  const cookingTickets = tickets.filter((t) => t.status === "preparing");
  const readyTickets = tickets.filter((t) => t.status === "ready_for_pickup");

  const currentTickets =
    activeTab === "incoming"
      ? incomingTickets
      : activeTab === "preparing"
      ? cookingTickets
      : readyTickets;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.hubTitle}>KITCHEN HUB #1</Text>
          <Text style={styles.hubSub}>Laxmi Nagar Dark Kitchen</Text>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setShow86Modal(true)}
            style={styles.inventoryBtn}
          >
            <GoIcon.Briefcase size={14} color={Palette.forestGreen} />
            <Text style={styles.inventoryBtnText}> 86 Items</Text>
          </TouchableOpacity>

          <View style={styles.kitchenSwitchRow}>
            <Text style={styles.switchLabel}>{isKitchenOpen ? "OPEN" : "PAUSED"}</Text>
            <Switch
              value={isKitchenOpen}
              onValueChange={setIsKitchenOpen}
              trackColor={{ false: Palette.error, true: Palette.deepGreen }}
              thumbColor={Palette.white}
            />
          </View>
        </View>
      </View>

      {/* 3 Column Navigation Tabs */}
      <View style={styles.tabsRow}>
        {[
          { id: "incoming", label: "Incoming", count: incomingTickets.length },
          { id: "preparing", label: "Cooking", count: cookingTickets.length },
          { id: "ready", label: "Ready", count: readyTickets.length },
        ].map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              activeOpacity={0.8}
              onPress={() => setActiveTab(tab.id as KDSColumn)}
              style={[styles.tabBtn, isSelected && styles.tabBtnSelected]}
            >
              <Text style={[styles.tabLabel, isSelected && styles.tabLabelSelected]}>
                {tab.label}
              </Text>
              <View style={[styles.tabBadge, isSelected && styles.tabBadgeSelected]}>
                <Text style={[styles.tabBadgeText, isSelected && styles.tabBadgeTextSelected]}>
                  {tab.count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Queue Tickets Scroll View */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {currentTickets.length === 0 ? (
          <GoEmptyState
            icon={<GoIcon.Kitchen size={36} color={Palette.night.accentLime} />}
            title={`No ${activeTab} orders`}
            description="Incoming orders placed by customers in Laxmi Nagar will appear here in real time."
          />
        ) : (
          currentTickets.map((ticket) => (
            <KDSOrderTicket
              key={ticket.orderId}
              ticket={ticket}
              onAdvanceStatus={handleAdvanceStatus}
            />
          ))
        )}
      </ScrollView>

      {/* 86 Menu Inventory Modal */}
      <Inventory86Modal visible={show86Modal} onClose={() => setShow86Modal(false)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.night.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Palette.night.surface,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  hubTitle: {
    ...Typography.titleMedium,
    color: Palette.night.ink,
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  hubSub: {
    ...Typography.caption,
    color: Palette.night.accentLime,
    fontSize: 11,
    fontWeight: "700",
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  inventoryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  inventoryBtnText: {
    ...Typography.caption,
    color: Palette.night.ink,
    fontWeight: "800",
    fontSize: 12,
  },
  kitchenSwitchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  switchLabel: {
    ...Typography.caption,
    color: Palette.night.ink,
    fontSize: 10,
    fontWeight: "900",
  },
  tabsRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Palette.night.surface,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  tabBtnSelected: {
    backgroundColor: Palette.night.primary,
  },
  tabLabel: {
    ...Typography.bodyMedium,
    color: Palette.night.textMuted,
    fontSize: 13,
    fontWeight: "700",
    marginRight: 6,
  },
  tabLabelSelected: {
    color: Palette.night.background,
    fontWeight: "800",
  },
  tabBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  tabBadgeSelected: {
    backgroundColor: Palette.night.background,
  },
  tabBadgeText: {
    ...Typography.caption,
    color: Palette.night.ink,
    fontSize: 11,
    fontWeight: "900",
  },
  tabBadgeTextSelected: {
    color: Palette.night.accentLime,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
});
