import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { OrderStatus } from "@goserve/domain-models";

export interface GoActiveOrderPillProps {
  orderId: string;
  status: OrderStatus;
  etaMinutes: number;
  itemSummary: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const GoActiveOrderPill: React.FC<GoActiveOrderPillProps> = ({
  orderId,
  status,
  etaMinutes,
  itemSummary,
  onPress,
  style,
  testID,
}) => {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  const getStatusText = (): string => {
    switch (status) {
      case "confirmed":
      case "kitchen_accepted":
      case "preparing":
        return "Preparing your order";
      case "ready_for_pickup":
      case "rider_assigned":
        return "Rider on the way to kitchen";
      case "out_for_delivery":
        return "Out for delivery";
      case "arriving":
        return "Arriving at your doorstep";
      default:
        return "Active order";
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={[styles.container, style]}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Active order: ${getStatusText()}, arriving in ${etaMinutes} minutes. ${itemSummary}`}
    >
      <View style={styles.leftRow}>
        <Animated.View style={[styles.pulsingDot, { opacity: pulseAnim }]} />
        <Text style={styles.etaText}>{etaMinutes} mins</Text>
        <Text style={styles.bullet}>·</Text>
        <Text style={styles.statusText} numberOfLines={1}>
          {getStatusText()}
        </Text>
      </View>

      <View style={styles.rightRow}>
        <Text style={styles.summaryText} numberOfLines={1}>
          {itemSummary}
        </Text>
        <Text style={styles.chevron}>›</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Palette.ink,
    borderRadius: Radius.sm, // Square 6px
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  leftRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  pulsingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.lime,
    marginRight: 6,
  },
  etaText: {
    ...Typography.price,
    color: Palette.lime,
    fontSize: 13,
    fontWeight: "800",
  },
  bullet: {
    color: Palette.muted,
    marginHorizontal: 6,
  },
  statusText: {
    ...Typography.bodySmall,
    color: Palette.white,
    fontWeight: "700",
    fontSize: 12,
    flex: 1,
  },
  rightRow: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "35%",
  },
  summaryText: {
    ...Typography.caption,
    color: Palette.sage,
    fontSize: 11,
    marginRight: 4,
  },
  chevron: {
    color: Palette.white,
    fontSize: 18,
    fontWeight: "800",
  },
});
