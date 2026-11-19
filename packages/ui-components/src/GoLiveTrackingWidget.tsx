import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { OrderStatus } from "@goserve/domain-models";
import { GoIcon } from "./GoIcon";

export interface GoLiveTrackingWidgetProps {
  status: OrderStatus;
  etaMinutes: number;
  riderName?: string;
  riderPhone?: string;
  riderVehicle?: string;
  onCallRider?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const GoLiveTrackingWidget: React.FC<GoLiveTrackingWidgetProps> = ({
  status,
  etaMinutes,
  riderName,
  riderPhone,
  riderVehicle,
  onCallRider,
  style,
  testID,
}) => {
  // Compute progress percentage (0 to 100%)
  const getProgress = (): number => {
    switch (status) {
      case "confirmed":
      case "kitchen_accepted":
        return 0.15;
      case "preparing":
        return 0.4;
      case "ready_for_pickup":
      case "rider_assigned":
        return 0.6;
      case "out_for_delivery":
        return 0.8;
      case "arriving":
        return 0.95;
      case "delivered":
        return 1.0;
      default:
        return 0.1;
    }
  };

  const getMainHeadline = (): string => {
    switch (status) {
      case "confirmed":
      case "kitchen_accepted":
        return "Order accepted by kitchen";
      case "preparing":
        return "Your meal is being prepared";
      case "ready_for_pickup":
      case "rider_assigned":
        return riderName ? `${riderName} is arriving at kitchen` : "Rider assigned";
      case "out_for_delivery":
        return riderName ? `${riderName} is on the way to you` : "Out for delivery";
      case "arriving":
        return "Arriving at your doorstep";
      case "delivered":
        return "Order delivered successfully";
      case "cancelled":
        return "Order cancelled";
      default:
        return "Order in progress";
    }
  };

  const progress = getProgress();

  return (
    <View style={[styles.cardContainer, style]} testID={testID}>
      <View style={styles.topRow}>
        <View style={styles.textColumn}>
          <Text style={styles.etaHeader}>
            Arriving in <Text style={styles.etaHighlight}>{etaMinutes} mins</Text>
          </Text>
          <Text style={styles.headlineText} numberOfLines={2}>
            {getMainHeadline()}
          </Text>
        </View>

        <View style={styles.badgeWrapper}>
          <GoIcon.CurryBowl size={20} color={Palette.forestGreen} />
        </View>
      </View>

      {/* Progress Track */}
      <View style={styles.progressBarBackground}>
        <View style={[styles.progressBarFill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>

      {/* Progress step dots */}
      <View style={styles.stepsRow}>
        <Text style={[styles.stepLabel, progress >= 0.2 && styles.stepLabelActive]}>
          Kitchen
        </Text>
        <Text style={[styles.stepLabel, progress >= 0.6 && styles.stepLabelActive]}>
          Packed
        </Text>
        <Text style={[styles.stepLabel, progress >= 0.8 && styles.stepLabelActive]}>
          On Road
        </Text>
        <Text style={[styles.stepLabel, progress >= 1.0 && styles.stepLabelActive]}>
          Enjoy
        </Text>
      </View>

      {/* Rider Info Card if assigned */}
      {riderName && (
        <View style={styles.riderRow}>
          <View style={styles.riderLeft}>
            <GoIcon.Scooter size={22} color={Palette.forestGreen} style={{ marginRight: Spacing.sm }} />
            <View>
              <Text style={styles.riderNameText}>{riderName}</Text>
              <Text style={styles.riderVehicleText}>{riderVehicle || "Electric Bike"}</Text>
            </View>
          </View>

          {onCallRider && (
            <TouchableOpacity onPress={onCallRider} style={styles.callBtn}>
              <GoIcon.Phone size={14} color={Palette.forestGreen} style={{ marginRight: 4 }} />
              <Text style={styles.callBtnText}>Call Partner</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: Palette.ink,
    borderRadius: Radius.sm, // Square 6px
    padding: Spacing.md,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.sm,
  },
  textColumn: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  etaHeader: {
    ...Typography.bodySmall,
    color: Palette.sage,
    fontSize: 12,
    fontWeight: "600",
  },
  etaHighlight: {
    ...Typography.price,
    color: Palette.warmYellow,
    fontSize: 13,
    fontWeight: "900",
  },
  headlineText: {
    ...Typography.titleMedium,
    color: Palette.white,
    fontWeight: "800",
    fontSize: 17,
    lineHeight: 22,
    marginTop: 3,
  },
  badgeWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeEmoji: {
    fontSize: 22,
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 3,
    overflow: "hidden",
    marginVertical: Spacing.xs,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: Palette.lime,
    borderRadius: 3,
  },
  stepsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  stepLabel: {
    ...Typography.caption,
    color: "rgba(255, 255, 255, 0.45)",
    fontSize: 10,
    fontWeight: "600",
  },
  stepLabelActive: {
    color: Palette.lime,
    fontWeight: "800",
  },
  riderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  riderLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  riderIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  riderNameText: {
    ...Typography.bodyMedium,
    color: Palette.white,
    fontWeight: "800",
    fontSize: 13,
  },
  riderVehicleText: {
    ...Typography.caption,
    color: Palette.sage,
    fontSize: 10,
    marginTop: 1,
  },
  callBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
  },
  callBtnText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "800",
    fontSize: 11,
  },
});
