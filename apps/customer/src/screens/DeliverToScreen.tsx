import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import {
  SavedAddressesList,
  SavedAddressItem,
} from "../components/SavedAddressesList";
import {
  RecentSearchesList,
  RecentSearchItem,
} from "../components/RecentSearchesList";

export interface DeliverToScreenProps {
  onBack?: () => void;
  onUseLocation?: () => void;
  onSearchChange?: (text: string) => void;
  findingLocation?: boolean;
  savedAddresses?: SavedAddressItem[];
  selectedAddressId?: string | null;
  onSelectSavedAddress?: (item: SavedAddressItem) => void;
  onEditSavedAddress?: (item: SavedAddressItem) => void;
  recents?: RecentSearchItem[];
  onSelectRecent?: (item: RecentSearchItem) => void;
  onClearRecents?: () => void;
}

const DEFAULT_SAVED_ADDRESSES: SavedAddressItem[] = [
  {
    id: "saved-1",
    label: "Home",
    address: "Flat 302, Maurya Apartments, Boring Road, Patna",
    pincode: "800001",
    distanceKm: 0.6,
  },
  {
    id: "saved-2",
    label: "Office",
    address: "Tech Park, Fraser Road, Patna, Bihar",
    pincode: "800001",
    distanceKm: 2.4,
  },
];

const DEFAULT_RECENTS: RecentSearchItem[] = [
  {
    id: "rec-1",
    name: "Dak Bungalow Crossing",
    address: "Fraser Road, Patna",
  },
  {
    id: "rec-2",
    name: "Bailey Road",
    address: "Raja Bazar, Patna",
  },
];

/**
 * Story S2.1d (XS): Wire Saved & Recent Lists into DeliverToScreen
 * Reference: origin/main:app/src/screens/DeliverToScreen.tsx & screens-baseline/deliver-to.png
 * - Header: Back arrow (←) + Title: "Deliver to"
 * - Top Search Bar: Search input with placeholder: "Search for area, street name..."
 *   with clear (Close) button
 * - "Use current location" Action Card: Left GPS target locate icon, Title: "Use current location"
 * - Saved Addresses List (Home, Office with distance chips)
 * - Recently Searched List (Metro Station, Nirman Vihar with clock chips)
 */
export const DeliverToScreen: React.FC<DeliverToScreenProps> = ({
  onBack,
  onUseLocation,
  onSearchChange,
  findingLocation = false,
  savedAddresses = DEFAULT_SAVED_ADDRESSES,
  selectedAddressId,
  onSelectSavedAddress,
  onEditSavedAddress,
  recents = DEFAULT_RECENTS,
  onSelectRecent,
  onClearRecents,
}) => {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [recentList, setRecentList] = useState<RecentSearchItem[]>(recents);

  const handleQueryChange = (text: string) => {
    setQuery(text);
    onSearchChange?.(text);
  };

  const handleClear = () => {
    setQuery("");
    onSearchChange?.("");
  };

  const handleClearRecentsList = () => {
    setRecentList([]);
    onClearRecents?.();
  };

  return (
    <View style={styles.screenContainer}>
      <StatusBar style="dark" />

      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 20) + 8,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          testID="deliver-to-back-button"
        >
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Deliver to</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingBottom: Math.max(insets.bottom, 20) + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Search Bar Box */}
        <View style={styles.searchBarContainer}>
          <GoIcon.Search size={18} color={Palette.forestGreen} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for area, street name..."
            placeholderTextColor="#7A857C"
            value={query}
            onChangeText={handleQueryChange}
            autoCorrect={false}
            testID="deliver-to-search-input"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={handleClear}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              testID="deliver-to-clear-button"
            >
              <GoIcon.Close size={16} color={Palette.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Use Current Location Action Card */}
        <TouchableOpacity
          style={styles.locationCard}
          onPress={onUseLocation}
          disabled={findingLocation}
          activeOpacity={0.85}
          testID="use-current-location-button"
        >
          <View style={styles.locationIconChip}>
            {findingLocation ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <GoIcon.Gps size={20} color="#FFFFFF" strokeWidth={2.2} />
            )}
          </View>
          <View style={styles.locationTextContainer}>
            <Text style={styles.locationTitle}>
              {findingLocation ? "Finding you…" : "Use current location"}
            </Text>
            <Text style={styles.locationSubtitle}>
              Using GPS · accurate within 10 m
            </Text>
          </View>
          <Text style={styles.chevronArrow}>›</Text>
        </TouchableOpacity>

        {/* Saved Addresses Section */}
        <SavedAddressesList
          addresses={savedAddresses}
          selectedId={selectedAddressId}
          onSelect={(item) => onSelectSavedAddress?.(item)}
          onEdit={(item) => onEditSavedAddress?.(item)}
        />

        {/* Recently Searched Section */}
        <RecentSearchesList
          recents={recentList}
          onSelect={(item) => onSelectRecent?.(item)}
          onClear={handleClearRecentsList}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.md,
    backgroundColor: Palette.cream,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(38, 53, 40, 0.08)",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  backArrow: {
    fontSize: 22,
    color: Palette.ink,
    fontWeight: "600",
  },
  headerTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 20,
    fontWeight: "700",
    color: Palette.ink,
    letterSpacing: -0.3,
  },
  headerSpacer: {
    width: 36,
  },
  scrollContainer: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
  },
  searchBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    height: 52,
    marginBottom: Spacing.base,
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontFamily: FontFamilies.body,
    fontSize: 15,
    color: Palette.ink,
  },
  clearIcon: {
    fontSize: 14,
    color: Palette.textMuted,
    paddingHorizontal: 4,
  },
  locationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    borderRadius: Radius.md,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: Spacing.sm,
  },
  locationIconChip: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
    flexShrink: 0,
  },
  gpsEmoji: {
    fontSize: 18,
    color: "#FFFFFF",
  },
  locationTextContainer: {
    flex: 1,
    flexDirection: "column",
  },
  locationTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "700",
    color: Palette.ink,
    marginBottom: 2,
  },
  locationSubtitle: {
    fontFamily: FontFamilies.body,
    fontSize: 12,
    color: Palette.textMuted,
  },
  chevronArrow: {
    fontSize: 22,
    color: Palette.textMuted,
    marginLeft: 8,
  },
});
