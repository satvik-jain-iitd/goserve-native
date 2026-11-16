import React from "react";
import { View, Text, StyleSheet, ViewStyle, TextStyle, StyleProp } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { formatCurrencyINR } from "@goserve/shared-utils";

export interface GoPriceDisplayProps {
  price: number;
  strikethroughPrice?: number;
  size?: "sm" | "md" | "lg";
  style?: StyleProp<ViewStyle>;
  priceStyle?: StyleProp<TextStyle>;
  showSavingsTag?: boolean;
}

export const GoPriceDisplay: React.FC<GoPriceDisplayProps> = ({
  price,
  strikethroughPrice,
  size = "md",
  style,
  priceStyle,
  showSavingsTag = false,
}) => {
  const hasDiscount = strikethroughPrice !== undefined && strikethroughPrice > price;
  const savingsPercent = hasDiscount
    ? Math.round(((strikethroughPrice - price) / strikethroughPrice) * 100)
    : 0;

  const getPriceFontSize = (): number => {
    switch (size) {
      case "sm":
        return 13;
      case "lg":
        return 20;
      case "md":
      default:
        return 16;
    }
  };

  const getStrikethroughFontSize = (): number => {
    switch (size) {
      case "sm":
        return 11;
      case "lg":
        return 14;
      case "md":
      default:
        return 12;
    }
  };

  return (
    <View style={[styles.container, style]}>
      <Text
        style={[
          styles.currentPrice,
          { fontSize: getPriceFontSize() },
          priceStyle,
        ]}
      >
        {formatCurrencyINR(price)}
      </Text>

      {hasDiscount && (
        <Text
          style={[
            styles.strikethroughPrice,
            { fontSize: getStrikethroughFontSize() },
          ]}
        >
          {formatCurrencyINR(strikethroughPrice)}
        </Text>
      )}

      {hasDiscount && showSavingsTag && (
        <View style={styles.savingsTag}>
          <Text style={styles.savingsText}>{savingsPercent}% OFF</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  currentPrice: {
    ...Typography.price,
    color: Palette.ink,
    fontWeight: "800",
  },
  strikethroughPrice: {
    ...Typography.price,
    color: Palette.muted,
    textDecorationLine: "line-through",
    marginLeft: 6,
    fontWeight: "500",
  },
  savingsTag: {
    backgroundColor: Palette.lime,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    marginLeft: 6,
  },
  savingsText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 10,
  },
});
