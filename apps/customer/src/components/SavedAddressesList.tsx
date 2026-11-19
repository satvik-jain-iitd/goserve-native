import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface SavedAddressItem {
  id: string;
  label: string;
  address: string;
  pincode?: string;
  distanceKm?: number;
  latitude?: number;
  longitude?: number;
}

export interface SavedAddressesListProps {
  addresses: SavedAddressItem[];
  selectedId?: string | null;
  onSelect: (item: SavedAddressItem) => void;
  onEdit?: (item: SavedAddressItem) => void;
  style?: StyleProp<ViewStyle>;
}

const renderAddressIcon = (label: string): React.ReactNode => {
  if (/home|ghar|house|nani/i.test(label)) {
    return <GoIcon.Home size={16} color={Palette.forestGreen} />;
  }
  if (/office|work|shop/i.test(label)) {
    return <GoIcon.Briefcase size={16} color={Palette.forestGreen} />;
  }
  return <GoIcon.Pin size={16} color={Palette.forestGreen} />;
};

/**
 * Story S2.1b (XS): SavedAddressesList Component
 * Reference: origin/main:app/src/screens/DeliverToScreen.tsx & screens-baseline/deliver-to.png
 * - Section Title: "SAVED ADDRESSES"
 * - Address Row:
 *     - Left icon: Home, Work (Briefcase), Pin
 *     - Middle: Label + distance badge + full address
 *     - Right: Three-dots (⋮) for edit
 *     - Tap triggers onSelect(item)
 * - Empty state: returns null if addresses array is empty
 */
export const SavedAddressesList: React.FC<SavedAddressesListProps> = ({
  addresses,
  selectedId,
  onSelect,
  onEdit,
  style,
}) => {
  if (!addresses || addresses.length === 0) {
    return null;
  }

  return (
    <View style={[styles.container, style]} testID="saved-addresses-list">
      {/* Section Header */}
      <Text style={styles.sectionTitle}>SAVED ADDRESSES</Text>

      {/* Card enclosing address rows */}
      <View style={styles.card}>
        {addresses.map((item, index) => {
          const isSelected = item.id === selectedId;
          const isLast = index === addresses.length - 1;

          return (
            <View
              key={item.id}
              style={[
                styles.rowContainer,
                !isLast && styles.rowDivider,
                isSelected && styles.selectedRow,
              ]}
            >
              <TouchableOpacity
                style={styles.mainRowTouchable}
                onPress={() => onSelect(item)}
                activeOpacity={0.7}
                testID={`address-row-${item.id}`}
              >
                {/* Left Icon Chip */}
                <View style={styles.iconChip}>
                  {renderAddressIcon(item.label)}
                </View>

                {/* Middle Content */}
                <View style={styles.contentColumn}>
                  <View style={styles.labelRow}>
                    <Text style={styles.labelText}>{item.label}</Text>
                    {item.distanceKm !== undefined && (
                      <View style={styles.distanceBadge}>
                        <Text style={styles.distanceText}>
                          {item.distanceKm.toFixed(1)} km away
                        </Text>
                      </View>
                    )}
                    {isSelected && (
                      <View style={styles.selectedBadge}>
                        <Text style={styles.selectedBadgeText}>Selected</Text>
                      </View>
                    )}
                  </View>

                  <Text
                    style={styles.addressText}
                    numberOfLines={2}
                    ellipsizeMode="tail"
                  >
                    {item.address}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Right Three Dots Action */}
              {onEdit && (
                <TouchableOpacity
                  style={styles.moreButton}
                  onPress={() => onEdit(item)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  testID={`edit-address-${item.id}`}
                >
                  <Text style={styles.moreIcon}>⋮</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.sm,
    width: "100%",
  },
  sectionTitle: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    letterSpacing: 0.6,
    color: Palette.textMuted,
    marginBottom: Spacing.xs,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    borderRadius: Radius.md,
    overflow: "hidden",
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  rowContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: "#EEF2E8",
  },
  selectedRow: {
    backgroundColor: "#F7FAF2",
  },
  mainRowTouchable: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  iconChip: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: "#F4F7EE",
    borderWidth: 1,
    borderColor: "#E2E8DC",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    flexShrink: 0,
  },
  iconEmoji: {
    fontSize: 18,
  },
  contentColumn: {
    flex: 1,
    flexDirection: "column",
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 3,
  },
  labelText: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "700",
    color: Palette.ink,
  },
  distanceBadge: {
    backgroundColor: "#EDF5DF",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  distanceText: {
    fontFamily: FontFamilies.mono,
    fontSize: 10,
    color: Palette.forestGreen,
    fontWeight: "600",
  },
  selectedBadge: {
    backgroundColor: Palette.forestGreen,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  selectedBadgeText: {
    fontFamily: FontFamilies.mono,
    fontSize: 9.5,
    color: "#FFFFFF",
    fontWeight: "700",
  },
  addressText: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: Palette.textMuted,
    lineHeight: 17,
  },
  moreButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  moreIcon: {
    fontSize: 18,
    fontWeight: "700",
    color: Palette.textMuted,
  },
});
