import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { SLABreachAlert } from "@goserve/domain-models";
import { GoIcon } from "@goserve/ui-components";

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
          <View style={styles.stageRow}>
            {alert.stage === "kitchen" ? (
              <GoIcon.Kitchen size={14} color={Palette.forestGreen} />
            ) : (
              <GoIcon.Scooter size={14} color={Palette.forestGreen} />
            )}
            <Text style={styles.stageText}>
              {alert.stage === "kitchen" ? " Kitchen Cooking" : " Rider Transit"}
            </Text>
          </View>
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
          onPress={() =>
            Alert.alert("Ops Intervention", `Escalated order #${alert.displayId} to Laxmi Nagar Hub Supervisor.`)
          }
          style={styles.expediteBtn}
        >
          <GoIcon.Lightning size={13} color={Palette.white} />
          <Text style={styles.expediteBtnText}> Expedite</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Owner rule: 6px square corners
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
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.xs,
  },
  orderIdCol: {
    flex: 1,
  },
  stageRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  orderIdText: {
    ...Typography.headline,
    fontWeight: "800",
    color: Palette.ink,
  },
  stageText: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontWeight: "700",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  badgeWarning: {
    backgroundColor: Palette.warmYellow,
  },
  badgeCritical: {
    backgroundColor: Palette.error,
  },
  badgeText: {
    ...Typography.caption,
    fontWeight: "800",
    color: Palette.ink,
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  riderText: {
    ...Typography.caption,
    color: Palette.textMuted,
  },
  expediteBtn: {
    backgroundColor: Palette.error,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    flexDirection: "row",
    alignItems: "center",
  },
  expediteBtnText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "800",
  },
});
