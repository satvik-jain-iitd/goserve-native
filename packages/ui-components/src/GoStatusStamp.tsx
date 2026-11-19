import React, { useEffect, useRef } from "react";
import { View, Text, Animated, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { OrderStatus } from "@goserve/domain-models";

export interface GoStatusStampProps {
  status: OrderStatus;
  style?: StyleProp<ViewStyle>;
  customLabel?: string;
}

export const GoStatusStamp: React.FC<GoStatusStampProps> = ({
  status,
  style,
  customLabel,
}) => {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  const isLive = [
    "confirmed",
    "kitchen_accepted",
    "preparing",
    "ready_for_pickup",
    "rider_assigned",
    "out_for_delivery",
    "arriving",
  ].includes(status);

  useEffect(() => {
    if (isLive) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0.35,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [isLive, pulseAnim]);

  const getStatusConfig = () => {
    switch (status) {
      case "confirmed":
      case "kitchen_accepted":
        return {
          label: "Order Confirmed",
          color: Palette.deepGreen,
          bgColor: Palette.sage,
        };
      case "preparing":
        return {
          label: "Kitchen is Preparing",
          color: Palette.deepGreen,
          bgColor: Palette.lime,
        };
      case "ready_for_pickup":
      case "rider_assigned":
        return {
          label: "Rider Assigned",
          color: Palette.deepGreen,
          bgColor: Palette.sage,
        };
      case "out_for_delivery":
        return {
          label: "Out for Delivery",
          color: Palette.white,
          bgColor: Palette.deepGreen,
        };
      case "arriving":
        return {
          label: "Arriving in 2 Mins",
          color: Palette.ink,
          bgColor: Palette.warmYellow,
        };
      case "delivered":
        return {
          label: "Delivered",
          color: Palette.white,
          bgColor: Palette.deepGreen,
        };
      case "cancelled":
      case "payment_failed":
        return {
          label: "Cancelled",
          color: Palette.white,
          bgColor: Palette.error,
        };
      default:
        return {
          label: status.replace("_", " "),
          color: Palette.ink,
          bgColor: Palette.border,
        };
    }
  };

  const config = getStatusConfig();
  const label = customLabel || config.label;

  return (
    <View style={[styles.stampContainer, { backgroundColor: config.bgColor }, style]}>
      {isLive && (
        <Animated.View
          style={[
            styles.pulseDot,
            { backgroundColor: config.color, opacity: pulseAnim },
          ]}
        />
      )}
      <Text style={[styles.stampText, { color: config.color }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  stampContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.xs, // Square rubber stamp (4px)
    alignSelf: "flex-start",
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  stampText: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
});
