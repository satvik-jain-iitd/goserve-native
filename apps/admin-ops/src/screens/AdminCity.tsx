import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { KitchenLocation, type Loc } from "./KitchenLocation";

export interface AdminCityProps {
  onOpenKitchen?: (k: { id: string; name: string }) => void;
  /** A tap on a kitchen's Location row (web opens the pin map there). */
  onOpenLocation?: (k: { id: string; name: string }) => void;
  testID?: string;
}

export const AdminCity: React.FC<AdminCityProps> = ({
  onOpenKitchen,
  onOpenLocation,
  testID = "admin-city",
}) => {
  const [kitchens] = useState([
    {
      id: "kitchen-1",
      name: "Central Hub #1",
      address: "Boring Canal Road, Patna",
      phone: "+91 98110 11223",
      open: true,
      opensAt: "11:00 AM",
      closesAt: "11:00 PM",
      loc: { lat: 25.612, lng: 85.1215, at: "2026-11-20T06:30:00Z" } as Loc | null,
    },
    {
      id: "kitchen-2",
      name: "Kankarbagh Hub #2",
      address: "Main Road, Kankarbagh, Patna",
      phone: "+91 98110 33445",
      open: false,
      opensAt: "11:00 AM",
      closesAt: "11:00 PM",
      loc: null as Loc | null,
    },
  ]);

  const [riders] = useState([
    {
      id: "rider-1",
      name: "Raju Kumar",
      phone: "+91 98110 99887",
      online: true,
      lastLat: 25.612,
      lastLng: 85.123,
    },
    {
      id: "rider-2",
      name: "Amit Sharma",
      phone: "+91 98110 55667",
      online: false,
      lastLat: null,
      lastLng: null,
    },
  ]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentInner} testID={testID}>
      {/* City Kicker */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Kitchen Hubs · Patna</Text>
      </View>

      {/* Kitchen Hubs Cards */}
      {kitchens.map((k) => (
        <View key={k.id} style={styles.card}>
        <TouchableOpacity testID={`kitchen-${k.id}`} accessibilityRole="button" accessibilityLabel={`Open menu of ${k.name}`} onPress={() => onOpenKitchen?.(k)}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardName}>{k.name}</Text>
              <Text style={styles.cardAddress}>{k.address}</Text>
            </View>
            <View style={[styles.statusDot, k.open ? styles.dotOpen : styles.dotClosed]} />
          </View>
          <View style={styles.cardFooter}>
            <Text style={styles.cardHours}>Hours: {k.opensAt} - {k.closesAt}</Text>
            <Text style={styles.cardPhone}>{k.phone}</Text>
          </View>
        </TouchableOpacity>
          {/* Web AdminCity: each kitchen carries its Location row. */}
          <View style={styles.cardLocation}>
            <KitchenLocation loc={k.loc} address={k.loc ? k.address : null} onOpen={() => onOpenLocation?.(k)} />
          </View>
        </View>
      ))}

      {/* Fleet Riders */}
      <View style={[styles.sectionHeader, { marginTop: Spacing.xl }]}>
        <Text style={styles.sectionTitle}>Fleet Riders ({riders.length})</Text>
      </View>

      {riders.map((r) => (
        <View key={r.id} style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardName}>{r.name}</Text>
              <Text style={styles.cardPhone}>{r.phone}</Text>
            </View>
            <View style={[styles.statusChip, r.online ? styles.chipOnline : styles.chipOffline]}>
              <Text style={[styles.chipText, r.online ? styles.chipTextOnline : styles.chipTextOffline]}>
                {r.online ? "ONLINE" : "OFFLINE"}
              </Text>
            </View>
          </View>
          {r.online && r.lastLat ? (
            <Text style={styles.gpsCoords}>
              GPS: {r.lastLat.toFixed(3)}, {r.lastLng?.toFixed(3)} · active
            </Text>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  cardLocation: { marginTop: Spacing.md },
  container: {
    flex: 1,
    backgroundColor: Palette.night.background,
  },
  contentInner: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  sectionHeader: {
    paddingVertical: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: FontFamilies.serif,
    fontSize: 18,
    fontWeight: "700",
    color: Palette.cream,
  },
  card: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.borderMuted,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.sm,
  },
  cardName: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: Palette.forestGreen,
    marginBottom: 2,
  },
  cardAddress: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    color: Palette.textMuted,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Palette.borderMuted,
  },
  cardHours: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.textMuted,
  },
  cardPhone: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.forestGreen,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  dotOpen: {
    backgroundColor: "#16A34A",
  },
  dotClosed: {
    backgroundColor: "#9CA3AF",
  },
  statusChip: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
  },
  chipOnline: {
    backgroundColor: "#DEF7EC",
  },
  chipOffline: {
    backgroundColor: Palette.borderMuted,
  },
  chipText: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    fontWeight: "700",
  },
  chipTextOnline: {
    color: "#03543F",
  },
  chipTextOffline: {
    color: Palette.textMuted,
  },
  gpsCoords: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.forestGreen,
    marginTop: 6,
  },
});
