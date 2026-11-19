import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { apiClient, realtimeBus } from "@goserve/api-client";

export interface AdminSimProps {
  testID?: string;
}

export const AdminSim: React.FC<AdminSimProps> = ({
  testID = "admin-sim",
}) => {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleFireSyntheticOrder = async () => {
    setBusy(true);
    try {
      const syntheticOrder = await apiClient.createOrder({
        items: [
          {
            id: "line-sim-1",
            menuItemId: "item-1",
            name: "Classic Rajma Chawal Bowl",
            price: 139,
            quantity: 1,
            isVeg: true,
            totalItemPrice: 139,
          },
        ],
        address: {
          id: "addr-sim",
          label: "Other",
          houseNumber: "Flat 204",
          streetName: "Bailey Road",
          city: "Patna",
          state: "Bihar",
          pincode: "800001",
          contactName: "Simulated Customer",
          contactPhone: "+91 98110 00001",
          location: { latitude: 25.61, longitude: 85.12 },
        },
        paymentMethod: "cod",
      });
      setMessage(`Fired synthetic order: ${syntheticOrder.displayId}`);
    } catch {
      setMessage("Failed to fire synthetic order.");
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateRiderDuty = async () => {
    await apiClient.setRiderDuty("online");
    realtimeBus.publish("rider:duty_changed", {
      riderId: "rider-sim",
      online: true,
    });
    setMessage("Simulated rider duty: ONLINE");
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentInner} testID={testID}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Synthetic City Simulator</Text>
        <Text style={styles.cardSub}>
          Fire synthetic customer journeys and monitor real-time order progression across all 4 apps.
        </Text>

        {message ? (
          <View style={styles.messageBox}>
            <Text style={styles.messageText}>{message}</Text>
          </View>
        ) : null}

        <View style={styles.actionsStack}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleFireSyntheticOrder}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Fire Synthetic Order"
          >
            {busy ? (
              <ActivityIndicator size="small" color={Palette.white} />
            ) : (
              <Text style={styles.actionBtnText}>Fire 1 Synthetic Order (Patna)</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={handleSimulateRiderDuty}
            accessibilityRole="button"
            accessibilityLabel="Force Rider Online"
          >
            <Text style={styles.outlineBtnText}>Force Rider Online (Sim)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.night.background,
  },
  contentInner: {
    padding: Spacing.lg,
  },
  card: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.borderMuted,
  },
  cardTitle: {
    fontFamily: FontFamilies.serif,
    fontSize: 20,
    fontWeight: "700",
    color: Palette.forestGreen,
    marginBottom: 4,
  },
  cardSub: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    color: Palette.textMuted,
    lineHeight: 18,
    marginBottom: Spacing.lg,
  },
  messageBox: {
    backgroundColor: "#DEF7EC",
    borderRadius: Radius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  messageText: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    color: "#03543F",
  },
  actionsStack: {
    gap: Spacing.md,
  },
  actionBtn: {
    backgroundColor: Palette.forestGreen,
    borderRadius: Radius.sm,
    paddingVertical: 14,
    alignItems: "center",
  },
  actionBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 15,
    color: Palette.cream,
  },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: Palette.forestGreen,
    borderRadius: Radius.sm,
    paddingVertical: 12,
    alignItems: "center",
  },
  outlineBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 15,
    color: Palette.forestGreen,
  },
});
