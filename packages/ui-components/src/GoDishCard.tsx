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
import { rs } from "@goserve/shared-utils";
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
  const primaryTag = item.tags && item.tags.length > 0 ? item.tags[0] : null;

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={onPressCard}
      disabled={isSoldOut && !onPressCard}
      style={[styles.card, isSoldOut && styles.cardSoldOut, style]}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.isVeg ? "Vegetarian" : "Non-vegetarian"}, Price ${rs(item.price)}`}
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

        {/* Tag Pill (e.g. Bestseller / Chef Special) */}
        {primaryTag && (
          <View style={styles.tagBadge}>
            <Text style={styles.tagBadgeText}>{primaryTag.toUpperCase()}</Text>
          </View>
        )}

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
    borderRadius: Radius.sm, // Owner rule: square-shaped with small radius (6px), no circular pill
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: Spacing.md,
  },
  cardSoldOut: {
    opacity: 0.7,
  },
  imageContainer: {
    width: "100%",
    aspectRatio: 1.25,
    backgroundColor: "rgba(38, 53, 40, 0.05)",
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
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  vegIndicatorOuter: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  vegIndicatorInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tagBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: Palette.accentYellow,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  tagBadgeText: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: "900",
    color: Palette.ink,
    letterSpacing: 0.4,
  },
  customizableBadge: {
    position: "absolute",
    bottom: 6,
    left: 8,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  customizableText: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: "800",
    color: Palette.textMuted,
  },
  soldOutOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(38, 53, 40, 0.7)",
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
    padding: Spacing.sm + 2,
  },
  title: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontWeight: "800",
    fontSize: 14,
    lineHeight: 18,
    minHeight: 36,
  },
  portionText: {
    ...Typography.caption,
    color: Palette.textMuted,
    marginTop: 2,
    marginBottom: 6,
    fontSize: 11,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
});
