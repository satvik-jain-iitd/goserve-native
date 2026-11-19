import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  PanResponder,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { CenterPinDropper } from "../components/CenterPinDropper";
import { MapAddressSheet } from "../components/MapAddressSheet";

export interface PinLocation {
  pin: string;
  area: string;
  street: string;
  latitude?: number;
  longitude?: number;
}

export interface PinMapScreenProps {
  initialLocation?: PinLocation;
  onBack?: () => void;
  onSearch?: () => void;
  onConfirmLocation: (loc: PinLocation) => void;
}

export function PinMapScreen({
  initialLocation = {
    pin: "800001",
    area: "Boring Road, Patna",
    street: "Near Boring Road Crossing, Patna, Bihar 800001",
    latitude: 25.6120,
    longitude: 85.1215,
  },
  onBack,
  onSearch,
  onConfirmLocation,
}: PinMapScreenProps) {
  const insets = useSafeAreaInsets();
  const [isDragging, setIsDragging] = useState(false);
  const [location, setLocation] = useState<PinLocation>(initialLocation);

  // Pan responder to simulate interactive map drag gesture & pin lift
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      setIsDragging(true);
    },
    onPanResponderRelease: () => {
      setIsDragging(false);
    },
    onPanResponderTerminate: () => {
      setIsDragging(false);
    },
  });

  return (
    <View style={styles.container} testID="pin-map-screen">
      {/* Map Surface (.ui-pinmap-map) */}
      <View
        style={styles.mapSurface}
        testID="map-surface"
        {...panResponder.panHandlers}
      >
        {/* Subtle grid pattern / road vector placeholders */}
        <View style={styles.gridLinesContainer} pointerEvents="none">
          <View style={[styles.roadLine, { top: "35%", width: "100%", height: 18 }]} />
          <View style={[styles.roadLine, { top: "60%", width: "100%", height: 26 }]} />
          <View style={[styles.roadLineVertical, { left: "42%", height: "100%", width: 22 }]} />
          <View style={[styles.roadLineVertical, { left: "70%", height: "100%", width: 14 }]} />
          <View style={styles.waterFeature} />
        </View>
      </View>

      {/* Stationary Center Pin Dropper */}
      <CenterPinDropper isDragging={isDragging} />

      {/* Move map hint tooltip (.ui-pinmap-hint with pointer) */}
      <View style={styles.hintContainer} pointerEvents="none">
        <Text style={styles.hintText}>Move the map to set the pin</Text>
        <View style={styles.hintPointer} />
      </View>

      {/* Floating Top Bar (.ui-pinmap-top) */}
      <View style={[styles.topBar, { top: insets.top + 12 }]} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          activeOpacity={0.8}
          testID="pin-map-back-btn"
          aria-label="Back"
        >
          <GoIcon.Back size={20} color={Palette.ink} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.searchBar}
          onPress={onSearch}
          activeOpacity={0.85}
          testID="pin-map-search-btn"
          aria-label="Search an area or address"
        >
          <GoIcon.Search size={18} color={Palette.forestGreen} style={{ marginRight: 8 }} />
          <Text style={styles.searchText} numberOfLines={1}>
            Search an area or address
          </Text>
        </TouchableOpacity>
      </View>

      {/* Floating Bottom Card (.ui-pinmap-card) */}
      <MapAddressSheet
        title={location.area}
        subtitle={location.street}
        isServed={true}
        kitchenName="GoServe Central Patna Kitchen"
        etaMinutes={15}
        confirmLabel="Confirm & proceed"
        onConfirm={() => onConfirmLocation(location)}
        onCurrentLocation={() => {
          setLocation(initialLocation);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EBEFE8", // Map parchment tone
    position: "relative",
  },
  mapSurface: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#E8ECE4",
  },
  gridLinesContainer: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
  },
  roadLine: {
    position: "absolute",
    backgroundColor: "#FAFBF8",
    opacity: 0.9,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#DEE3D8",
  },
  roadLineVertical: {
    position: "absolute",
    backgroundColor: "#FAFBF8",
    opacity: 0.85,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#DEE3D8",
  },
  waterFeature: {
    position: "absolute",
    top: "78%",
    left: "15%",
    right: "10%",
    height: 70,
    backgroundColor: "#D6E3DF",
    borderRadius: 35,
    opacity: 0.7,
  },
  hintContainer: {
    position: "absolute",
    top: "38%",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 10,
  },
  hintText: {
    backgroundColor: Palette.forestGreen,
    color: Palette.white,
    fontFamily: FontFamilies.sans,
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.xs, // Strict 4px square corner
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  hintPointer: {
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: Palette.forestGreen,
  },
  topBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    zIndex: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.xs, // 4px square corner
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  searchBar: {
    flex: 1,
    height: 44,
    borderRadius: Radius.xs, // 4px square corner
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  searchText: {
    fontSize: 14,
    fontFamily: FontFamilies.sans,
    color: Palette.textMuted,
  },
});
