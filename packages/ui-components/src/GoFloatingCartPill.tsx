import React from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Platform,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { GoIcon } from "./GoIcon";

export interface GoFloatingCartPillProps {
  itemCount: number;
  totalAmount: number;
  thumbnailUrls?: string[];
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const GoFloatingCartPill: React.FC<GoFloatingCartPillProps> = ({
  itemCount,
  totalAmount,
  thumbnailUrls = [],
  onPress,
  style,
  testID,
}) => {
  if (itemCount <= 0) return null;

  // Max 3 thumbnails previewed
  const visibleThumbnails = thumbnailUrls.slice(0, 3);

  return (
    <View style={[styles.floatingWrapper, style]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        style={styles.pillContainer}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`View Cart with ${itemCount} items, total ${formatCurrencyINR(totalAmount)}`}
      >
        {/* Left: Overlapping Thumbnails */}
        {visibleThumbnails.length > 0 ? (
          <View style={styles.thumbnailsContainer}>
            {visibleThumbnails.map((url, idx) => (
              <Image
                key={idx}
                source={{ uri: url }}
                style={[styles.thumbnail, { left: idx * 16 }]}
              />
            ))}
          </View>
        ) : (
          <View style={styles.fallbackBagIcon}>
            <GoIcon.Briefcase size={18} color="#FFFFFF" />
          </View>
        )}

        {/* Center: Item Count & Total */}
        <View
          style={[
            styles.infoContainer,
            visibleThumbnails.length > 0 && {
              marginLeft: 18 + (visibleThumbnails.length - 1) * 16,
            },
          ]}
        >
          <Text style={styles.itemCountText}>
            {itemCount} {itemCount === 1 ? "ITEM" : "ITEMS"}
          </Text>
          <Text style={styles.amountText}>{formatCurrencyINR(totalAmount)}</Text>
        </View>

        {/* Right: View Cart Button */}
        <View style={styles.actionContainer}>
          <Text style={styles.viewCartText}>View Cart</Text>
          <Text style={styles.arrowText}>→</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  floatingWrapper: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 34 : 20,
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 999,
  },
  pillContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Palette.deepGreen,
    borderRadius: Radius.sm, // Owner rule: square-shaped with small radius (6px), no circular pills
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 8,
  },
  thumbnailsContainer: {
    width: 50,
    height: 32,
    position: "relative",
    justifyContent: "center",
  },
  thumbnail: {
    width: 32,
    height: 32,
    borderRadius: Radius.xs, // Small corner radius for square thumbnail
    borderWidth: 1.5,
    borderColor: Palette.white,
    position: "absolute",
    backgroundColor: Palette.border,
  },
  fallbackBagIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.xs,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  bagEmoji: {
    fontSize: 16,
  },
  infoContainer: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  itemCountText: {
    ...Typography.caption,
    color: Palette.sage,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  amountText: {
    ...Typography.price,
    color: Palette.white,
    fontSize: 16,
    fontWeight: "800",
  },
  actionContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radius.xs, // Square with small radius
  },
  viewCartText: {
    ...Typography.bodyMedium,
    color: Palette.white,
    fontWeight: "700",
    fontSize: 13,
  },
  arrowText: {
    color: Palette.white,
    fontSize: 16,
    fontWeight: "700",
    marginLeft: 4,
  },
});
