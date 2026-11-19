import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Palette, Radius, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface MapAddressSheetProps {
  title: string;
  subtitle: string;
  isServed?: boolean;
  kitchenName?: string;
  etaMinutes?: number;
  confirmLabel?: string;
  onConfirm: () => void;
  onCurrentLocation?: () => void;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function MapAddressSheet({
  title,
  subtitle,
  isServed = true,
  kitchenName = "GoServe Cloud Kitchen",
  etaMinutes = 24,
  confirmLabel = "Confirm & proceed",
  onConfirm,
  onCurrentLocation,
  busy = false,
  style,
  testID = "map-address-sheet",
}: MapAddressSheetProps) {
  return (
    <View style={[styles.card, style]} testID={testID}>
      {/* Current location floating button (.ui-pinmap-here) */}
      {onCurrentLocation && (
        <TouchableOpacity
          style={styles.currentLocationBtn}
          onPress={onCurrentLocation}
          activeOpacity={0.85}
          testID="map-current-location-btn"
        >
          <GoIcon.Gps size={20} color={Palette.forestGreen} />
          <Text style={styles.currentLocationText}>Current Location</Text>
        </TouchableOpacity>
      )}

      {/* Location info header */}
      <View style={styles.header}>
        <View style={styles.pinIconContainer}>
          {/* Map pin icon */}
          <GoIcon.Pin size={22} color={Palette.forestGreen} />
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      </View>

      {/* Serviceability status strip (.ui-pinmap-strip) */}
      <View
        style={[
          styles.statusStrip,
          isServed ? styles.statusStripServed : styles.statusStripUnserved,
        ]}
        testID="serviceability-pill"
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
          {isServed ? (
            <GoIcon.Check size={14} color={Palette.forestGreen} style={{ marginRight: 6 }} />
          ) : (
            <GoIcon.Close size={14} color={Palette.error} style={{ marginRight: 6 }} />
          )}
          <Text
            style={[
              styles.statusText,
              isServed ? styles.statusTextServed : styles.statusTextUnserved,
            ]}
          >
            {isServed
              ? `Served from ${kitchenName} · ${etaMinutes} mins`
              : "Outside delivery zone · 2.5 km limit"}
          </Text>
        </View>
      </View>

      {/* Confirm CTA button (.ui-btn.big) */}
      <TouchableOpacity
        style={[styles.confirmButton, busy && styles.confirmButtonBusy]}
        onPress={onConfirm}
        disabled={busy}
        activeOpacity={0.85}
        testID="map-address-confirm-btn"
      >
        {busy ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.confirmButtonText}>{confirmLabel}</Text>
        )}
      </TouchableOpacity>

      {/* Map credits (.ui-pinmap-credit) */}
      <Text style={styles.creditText}>© OpenStreetMap contributors</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  currentLocationBtn: {
    position: "absolute",
    left: "50%",
    bottom: "100%",
    transform: [{ translateX: -88 }, { translateY: -16 }],
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DEE3D8",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
    zIndex: 800,
  },
  currentLocationText: {
    fontFamily: FontFamilies.body,
    fontSize: 15,
    fontWeight: "600",
    color: Palette.ink,
  },
  creditText: {
    textAlign: "center",
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
    marginTop: 10,
  },
  card: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 24,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
    zIndex: 700,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  pinIconContainer: {
    marginTop: 2,
    marginRight: 10,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontFamily: FontFamilies.display,
    fontSize: 18,
    fontWeight: "600",
    color: Palette.ink,
    marginBottom: 3,
  },
  subtitle: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    lineHeight: 18,
    color: Palette.textMuted,
  },
  statusStrip: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  statusStripServed: {
    backgroundColor: Palette.accentLimeSoft || "#D4E5A3",
  },
  statusStripUnserved: {
    backgroundColor: "#FCE8E6",
  },
  statusText: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    fontWeight: "600",
  },
  statusTextServed: {
    color: Palette.forestGreen,
  },
  statusTextUnserved: {
    color: "#C5221F",
  },
  confirmButton: {
    height: 48,
    borderRadius: Radius.sm, // Owner rule: square-corner 6px
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonBusy: {
    opacity: 0.7,
  },
  confirmButtonText: {
    fontFamily: FontFamilies.body,
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
