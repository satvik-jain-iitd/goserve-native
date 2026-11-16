import React, { useState } from "react";
import { View, Text, Switch, StyleSheet, Alert } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoBottomSheet, GoButton } from "@goserve/ui-components";

export interface PincodeManagerModalProps {
  visible: boolean;
  onClose: () => void;
}

export const PincodeManagerModal: React.FC<PincodeManagerModalProps> = ({
  visible,
  onClose,
}) => {
  const [pincodes, setPincodes] = useState([
    { code: "110092", area: "Laxmi Nagar & Shakarpur", serviceable: true },
    { code: "110051", area: "Preet Vihar & Nirman Vihar", serviceable: true },
    { code: "110031", area: "Gandhi Nagar & Geeta Colony", serviceable: false },
  ]);

  const toggleService = (code: string) => {
    setPincodes((prev) =>
      prev.map((p) => (p.code === code ? { ...p, serviceable: !p.serviceable } : p))
    );
  };

  return (
    <GoBottomSheet
      visible={visible}
      onClose={onClose}
      title="Pincode Serviceability & Geofencing"
      subtitle="Controls delivery gates for Laxmi Nagar Hub #1"
      footer={
        <GoButton
          title="Save Changes"
          onPress={() => {
            Alert.alert("Geofence Updated", "Serviceability settings synced to customer app.");
            onClose();
          }}
          size="md"
        />
      }
    >
      <View style={styles.container}>
        {pincodes.map((pin) => (
          <View key={pin.code} style={styles.pinRow}>
            <View style={styles.pinInfo}>
              <Text style={styles.pinCode}>{pin.code}</Text>
              <Text style={styles.pinArea}>{pin.area}</Text>
            </View>

            <View style={styles.switchWrapper}>
              <Text
                style={[
                  styles.statusText,
                  pin.serviceable ? styles.textActive : styles.textInactive,
                ]}
              >
                {pin.serviceable ? "ACTIVE" : "DISABLED"}
              </Text>
              <Switch
                value={pin.serviceable}
                onValueChange={() => toggleService(pin.code)}
                trackColor={{ false: Palette.muted, true: Palette.deepGreen }}
                thumbColor={Palette.white}
              />
            </View>
          </View>
        ))}
      </View>
    </GoBottomSheet>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.xs,
  },
  pinRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  pinInfo: {
    flex: 1,
  },
  pinCode: {
    ...Typography.price,
    fontSize: 16,
    fontWeight: "900",
    color: Palette.ink,
  },
  pinArea: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    marginTop: 2,
  },
  switchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  textActive: {
    color: Palette.deepGreen,
  },
  textInactive: {
    color: Palette.muted,
  },
});
