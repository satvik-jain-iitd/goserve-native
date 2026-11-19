import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Switch,
  Image,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface MenuTopHeaderProps {
  label?: string;
  address?: string;
  userInitial?: string;
  userPhoto?: string | null;
  searchQuery?: string;
  onSearchChange?: (text: string) => void;
  onClearSearch?: () => void;
  onFilterPress?: () => void;
  vegOnly?: boolean;
  onVegOnlyChange?: (val: boolean) => void;
  onChangeLocation?: () => void;
  onProfilePress?: () => void;
  testID?: string;
}

export function MenuTopHeader({
  label = "Laxmi Nagar",
  address = "Near Metro Pillar 42, Vikas Marg, New Delhi 110092",
  userInitial = "P",
  userPhoto = null,
  searchQuery = "",
  onSearchChange,
  onClearSearch,
  onFilterPress,
  vegOnly = false,
  onVegOnlyChange,
  onChangeLocation,
  onProfilePress,
  testID = "menu-top-header",
}: MenuTopHeaderProps) {
  const insets = useSafeAreaInsets();
  const [internalQuery, setInternalQuery] = useState(searchQuery);

  const handleTextChange = (text: string) => {
    setInternalQuery(text);
    onSearchChange?.(text);
  };

  const handleClear = () => {
    setInternalQuery("");
    onClearSearch?.();
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + (Platform.OS === "ios" ? 8 : 12) },
      ]}
      testID={testID}
    >
      {/* Top Row: Address Dropdown + Profile Circle */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.whereButton}
          onPress={onChangeLocation}
          activeOpacity={0.8}
          testID="menu-location-btn"
          aria-label="Change delivery address"
        >
          <View style={styles.whereLabelRow}>
            {/* Map Pin */}
            <GoIcon.Pin size={18} color={Palette.forestGreen} />
            <Text style={styles.whereLabelText} numberOfLines={1}>
              {label}
            </Text>
            {/* Down Chevron */}
            <GoIcon.ChevronDown size={18} color={Palette.ink} />
          </View>
          <Text style={styles.whereLineText} numberOfLines={1}>
            {address}
          </Text>
        </TouchableOpacity>

        {/* Profile Circle (.ui-circle) */}
        <TouchableOpacity
          style={styles.profileCircle}
          onPress={onProfilePress}
          activeOpacity={0.8}
          testID="menu-profile-btn"
          aria-label="Profile and account"
        >
          {userPhoto ? (
            <Image source={{ uri: userPhoto }} style={styles.profileImage} />
          ) : (
            <Text style={styles.profileInitial}>{userInitial}</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Bottom Row: Search Box + Veg Toggle (.ui-top-search) */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          {/* Magnifying Glass */}
          <GoIcon.Search size={20} color={Palette.textMuted} />

          <TextInput
            style={styles.searchInput}
            placeholder="Search dishes"
            placeholderTextColor={Palette.textMuted}
            value={internalQuery}
            onChangeText={handleTextChange}
            testID="menu-search-input"
          />

          {/* Clear button */}
          {internalQuery.length > 0 && (
            <TouchableOpacity
              onPress={handleClear}
              activeOpacity={0.7}
              style={styles.clearBtn}
              testID="menu-search-clear-btn"
            >
              <GoIcon.Close size={14} color={Palette.ink} />
            </TouchableOpacity>
          )}

          {/* Filter Funnel Icon */}
          <TouchableOpacity
            onPress={onFilterPress}
            activeOpacity={0.7}
            style={styles.filterBtn}
            testID="menu-filter-btn"
            aria-label="Filter menu"
          >
            <GoIcon.Filter size={20} color={Palette.forestGreen} />
          </TouchableOpacity>
        </View>

        {/* Veg Only Switch (.ui-veg-top) */}
        <View style={styles.vegContainer} testID="menu-veg-toggle">
          <Text style={styles.vegLabel}>VEG</Text>
          <Switch
            value={vegOnly}
            onValueChange={onVegOnlyChange}
            trackColor={{ false: "#D1D5DB", true: Palette.forestGreen }}
            thumbColor={vegOnly ? "#FFFFFF" : "#F3F4F6"}
            style={Platform.OS === "web" ? { transform: [{ scale: 0.85 }] } : undefined}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Palette.cream,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#DEE3D8",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  whereButton: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  whereLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  whereLabelText: {
    fontFamily: FontFamilies.display,
    fontSize: 20,
    fontWeight: "800",
    color: Palette.ink,
    letterSpacing: -0.3,
  },
  whereLineText: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: Palette.textMuted,
  },
  profileCircle: {
    width: 38,
    height: 38,
    borderRadius: 19, // Profile avatar circular styling allowed per user exception
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  profileInitial: {
    fontFamily: FontFamilies.display,
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  profileImage: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
  },
  searchBox: {
    flex: 1,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 6, // Square with small radius (6px)
    borderWidth: 1,
    borderColor: "#DEE3D8",
    paddingHorizontal: 14,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamilies.body,
    fontSize: 15,
    color: Palette.ink,
    height: "100%",
  },
  clearBtn: {
    padding: 4,
  },
  clearBtnText: {
    fontSize: 14,
    color: Palette.textMuted,
    fontWeight: "600",
  },
  filterBtn: {
    padding: 4,
    marginLeft: 2,
  },
  vegContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    height: 48,
  },
  vegLabel: {
    fontFamily: FontFamilies.mono,
    fontSize: 10,
    fontWeight: "700",
    color: Palette.textMuted,
    letterSpacing: 0.6,
  },
});
