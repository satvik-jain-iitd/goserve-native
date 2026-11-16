import React from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { MenuItem } from "@goserve/domain-models";
import { GoPriceDisplay } from "./GoPriceDisplay";
import { GoQuantityStepper } from "./GoQuantityStepper";

export interface GoDishCardProps {
  item: MenuItem;
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  onPressCard?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const GoDishCard: React.FC<GoDishCardProps> = ({
  item,
  quantity,
  onIncrement,
  onDecrement,
  onPressCard,
  style,
  testID,
}) => {
  const isSoldOut = item.stockStatus === "sold_out";

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPressCard}
      disabled={isSoldOut && !onPressCard}
      style={[styles.card, isSoldOut && styles.cardSoldOut, style]}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.isVeg ? "Vegetarian" : "Non-vegetarian"}, Price ₹${item.price}`}
    >
      {/* Food Image Container */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: item.imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />

        {/* Veg / Non-Veg Indicator */}
        <View style={styles.vegIndicatorBadge}>
          <View
            style={[
              styles.vegIndicatorOuter,
              { borderColor: item.isVeg ? Palette.vegGreen : Palette.nonVegBrown },
            ]}
          >
            <View
              style={[
                styles.vegIndicatorInner,
                { backgroundColor: item.isVeg ? Palette.vegGreen : Palette.nonVegBrown },
              ]}
            />
          </View>
        </View>

        {/* Customizable Badge */}
        {item.isCustomizable && !isSoldOut && (
          <View style={styles.customizableBadge}>
            <Text style={styles.customizableText}>Customisable</Text>
          </View>
        )}

        {/* Sold Out Overlay */}
        {isSoldOut && (
          <View style={styles.soldOutOverlay}>
            <Text style={styles.soldOutText}>SOLD OUT</Text>
          </View>
        )}
      </View>

      {/* Dish Content */}
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {item.name}
        </Text>

        {item.portionDetails ? (
          <Text style={styles.portionText} numberOfLines={1}>
            {item.portionDetails}
          </Text>
        ) : null}

        {/* Bottom row: Price and Stepper */}
        <View style={styles.footerRow}>
          <GoPriceDisplay
            price={item.price}
            strikethroughPrice={item.strikethroughPrice}
            size="sm"
          />

          {!isSoldOut && (
            <GoQuantityStepper
              quantity={quantity}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
              size="sm"
              addLabel="ADD"
              testID={testID ? `${testID}-stepper` : undefined}
            />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Palette.border,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: Spacing.md,
  },
  cardSoldOut: {
    opacity: 0.7,
  },
  imageContainer: {
    width: "100%",
    aspectRatio: 1.15,
    backgroundColor: Palette.border,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  vegIndicatorBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: Palette.white,
    padding: 3,
    borderRadius: 4,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  vegIndicatorOuter: {
    width: 13,
    height: 13,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  vegIndicatorInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  customizableBadge: {
    position: "absolute",
    bottom: 8,
    left: 8,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  customizableText: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: "700",
    color: Palette.muted,
  },
  soldOutOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(38, 53, 40, 0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  soldOutText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "900",
    letterSpacing: 1,
    fontSize: 12,
  },
  content: {
    padding: Spacing.sm,
  },
  title: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontWeight: "700",
    fontSize: 14,
    lineHeight: 18,
    minHeight: 36,
  },
  portionText: {
    ...Typography.caption,
    color: Palette.muted,
    marginTop: 2,
    marginBottom: 8,
    fontSize: 11,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
});
