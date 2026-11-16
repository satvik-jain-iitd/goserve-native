import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { SLABreachAlert } from "@goserve/domain-models";

export interface SLARadarCardProps {
  alert: SLABreachAlert;
}

export const SLARadarCard: React.FC<SLARadarCardProps> = ({ alert }) => {
  const isCritical = alert.severity === "critical";

  return (
    <View style={[styles.card, isCritical ? styles.cardCritical : styles.cardWarning]}>
      <View style={styles.topRow}>
        <View style={styles.orderIdCol}>
          <Text style={styles.orderIdText}>#{alert.displayId}</Text>
          <Text style={styles.stageText}>
            Stage: {alert.stage === "kitchen" ? "🍳 Cooking" : "🛵 Transit"}
          </Text>
        </View>

        <View style={[styles.badge, isCritical ? styles.badgeCritical : styles.badgeWarning]}>
          <Text style={styles.badgeText}>
            {alert.elapsedMinutes}m / {alert.targetMinutes}m
          </Text>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.riderText}>
          {alert.assignedRider ? `Rider: ${alert.assignedRider}` : "No rider assigned yet"}
        </Text>

        <TouchableOpacity
          onPress={() => Alert.alert("Ops Intervention", `Escalated order #${alert.displayId} to Laxmi Nagar Hub Supervisor.`)}
          style={styles.expediteBtn}
        >
          <Text style={styles.expediteBtnText}>🚨 Expedite</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
    borderWidth: 1.5,
  },
  cardWarning: {
    borderColor: Palette.warmYellow,
    backgroundColor: "rgba(255, 222, 89, 0.08)",
  },
  cardCritical: {
    borderColor: Palette.error,
    backgroundColor: "rgba(179, 38, 30, 0.08)",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderIdCol: {
    flex: 1,
  },
  orderIdText: {
    ...Typography.price,
    fontSize: 14,
    fontWeight: "900",
    color: Palette.ink,
  },
  stageText: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  badgeWarning: {
    backgroundColor: Palette.warmYellow,
  },
  badgeCritical: {
    backgroundColor: Palette.error,
  },
  badgeText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "900",
    color: Palette.white,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.08)",
  },
  riderText: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
  },
  expediteBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  expediteBtnText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "800",
    color: Palette.ink,
  },
});
