import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { KDSTicket, OrderStatus } from "@goserve/domain-models";
import { GoButton, GoStatusStamp, GoIcon } from "@goserve/ui-components";

export interface KDSOrderTicketProps {
  ticket: KDSTicket;
  onAdvanceStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onReject?: (orderId: string) => void;
}

export const KDSOrderTicket: React.FC<KDSOrderTicketProps> = ({
  ticket,
  onAdvanceStatus,
  onReject,
}) => {
  const [completedItemIds, setCompletedItemIds] = useState<Set<string>>(new Set());

  const toggleItemDone = (itemId: string) => {
    setCompletedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const isPreparing = ticket.status === "preparing";
  const isIncoming = ticket.status === "confirmed" || ticket.status === "kitchen_accepted";

  return (
    <View style={styles.card}>
      {/* Top Bar */}
      <View style={styles.topRow}>
        <View>
          <Text style={styles.orderIdText}>#{ticket.displayId}</Text>
          <Text style={styles.timeText}>Target 8 mins SLA</Text>
        </View>
        <GoStatusStamp status={ticket.status} />
      </View>

      <View style={styles.divider} />

      {/* Items Checklist */}
      <View style={styles.itemsList}>
        {ticket.items.map((item) => {
          const isDone = completedItemIds.has(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.8}
              onPress={() => toggleItemDone(item.id)}
              style={[styles.itemRow, isDone && styles.itemRowDone]}
            >
              <View style={[styles.checkbox, isDone && styles.checkboxDone]}>
                {isDone && <GoIcon.Check size={14} color={Palette.forestGreen} strokeWidth={2.8} />}
              </View>

              <View style={styles.itemContent}>
                <Text style={[styles.itemName, isDone && styles.itemNameDone]}>
                  {item.name} <Text style={styles.qty}>× {item.quantity}</Text>
                </Text>

                {item.customizations && item.customizations.length > 0 && (
                  <View style={styles.customizationsRow}>
                    {item.customizations.map((c, i) => (
                      <Text key={i} style={styles.customizationTag}>
                        • {c.selectedOption.name}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Special instructions */}
      {ticket.specialInstructions ? (
        <View style={styles.instructionsBox}>
          <Text style={styles.instructionsText}>Note: {ticket.specialInstructions}</Text>
        </View>
      ) : null}

      <View style={styles.divider} />

      {/* Action Footer */}
      <View style={styles.actionRow}>
        {isIncoming && (
          <GoButton
            title="Accept & Start Cooking"
            onPress={() => onAdvanceStatus(ticket.orderId, "preparing")}
            variant="primary"
            size="md"
            style={styles.fullWidthBtn}
          />
        )}

        {isPreparing && (
          <GoButton
            title="Mark Ready for Rider"
            onPress={() => onAdvanceStatus(ticket.orderId, "ready_for_pickup")}
            variant="secondary"
            size="md"
            style={styles.fullWidthBtn}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.night.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderIdText: {
    ...Typography.price,
    fontSize: 18,
    fontWeight: "900",
    color: Palette.night.ink,
  },
  timeText: {
    ...Typography.caption,
    color: Palette.night.accentYellow,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginVertical: Spacing.sm,
  },
  itemsList: {
    gap: 8,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 4,
  },
  itemRowDone: {
    opacity: 0.45,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Palette.night.sage,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    marginTop: 2,
  },
  checkboxDone: {
    backgroundColor: Palette.night.accentLime,
    borderColor: Palette.night.accentLime,
  },
  checkMark: {
    color: Palette.night.background,
    fontSize: 12,
    fontWeight: "900",
  },
  itemContent: {
    flex: 1,
  },
  itemName: {
    ...Typography.bodyMedium,
    color: Palette.night.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  itemNameDone: {
    textDecorationLine: "line-through",
  },
  qty: {
    color: Palette.night.accentLime,
    fontWeight: "900",
  },
  customizationsRow: {
    marginTop: 2,
  },
  customizationTag: {
    ...Typography.caption,
    color: Palette.night.accentYellow,
    fontSize: 11,
    fontWeight: "600",
  },
  instructionsBox: {
    backgroundColor: "rgba(255, 222, 89, 0.12)",
    padding: Spacing.xs,
    borderRadius: Radius.sm,
    marginTop: Spacing.xs,
  },
  instructionsText: {
    ...Typography.caption,
    color: Palette.night.accentYellow,
    fontSize: 11,
  },
  actionRow: {
    marginTop: 2,
  },
  fullWidthBtn: {
    width: "100%",
  },
});
