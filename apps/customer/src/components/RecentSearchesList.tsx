import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
  Platform,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface RecentSearchItem {
  id: string;
  name: string;
  address: string;
  latitude?: number;
  longitude?: number;
  distanceKm?: number;
}

export interface RecentSearchesListProps {
  recents: RecentSearchItem[];
  onSelect: (item: RecentSearchItem) => void;
  onClear?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Story S2.1c (XS): RecentSearchesList Component
 * Reference: origin/main:app/src/screens/DeliverToScreen.tsx:135-155 & Board LF4b ("Recently searched")
 * - Section Title: "RECENTLY SEARCHED" (11px uppercase mono, muted text)
 * - Row Display:
 *     - Left icon: Clock chip (History SVG)
 *     - Middle: Name (15px semi-bold, ink green) + Subtitle (13px muted text)
 *     - Right: Chevron (›)
 *     - Tapping row triggers onSelect(item)
 * - Empty state: returns null if recents array is empty
 */
export const RecentSearchesList: React.FC<RecentSearchesListProps> = ({
  recents,
  onSelect,
  onClear,
  style,
}) => {
  if (!recents || recents.length === 0) {
    return null;
  }

  return (
    <View style={[styles.container, style]} testID="recent-searches-list">
      {/* Section Header */}
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>RECENTLY SEARCHED</Text>
        {onClear && (
          <TouchableOpacity
            onPress={onClear}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            testID="clear-recents-button"
          >
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Card enclosing recent search rows */}
      <View style={styles.card}>
        {recents.map((item, index) => {
          const isLast = index === recents.length - 1;

          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.rowContainer,
                !isLast && styles.rowDivider,
              ]}
              onPress={() => onSelect(item)}
              activeOpacity={0.7}
              testID={`recent-row-${item.id}`}
            >
              {/* Left Clock Chip */}
              <View style={styles.iconChip}>
                <GoIcon.History size={16} color={Palette.forestGreen} />
              </View>

              {/* Middle Content */}
              <View style={styles.contentColumn}>
                <Text style={styles.nameText} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text
                  style={styles.addressText}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.address}
                </Text>
              </View>

              {/* Right Chevron */}
              <Text style={styles.chevronArrow}>›</Text>
            </TouchableOpacity>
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
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    letterSpacing: 0.6,
    color: Palette.textMuted,
  },
  clearText: {
    fontFamily: FontFamilies.body,
    fontSize: 12,
    color: Palette.forestGreen,
    fontWeight: "600",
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
  iconChip: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: "#F4F7EE",
    borderWidth: 1,
    borderColor: "#E2E8DC",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    flexShrink: 0,
  },
  clockEmoji: {
    fontSize: 14,
  },
  contentColumn: {
    flex: 1,
    flexDirection: "column",
  },
  nameText: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "700",
    color: Palette.ink,
    marginBottom: 2,
  },
  addressText: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: Palette.textMuted,
  },
  chevronArrow: {
    fontSize: 20,
    color: Palette.textMuted,
    marginLeft: 8,
  },
});
