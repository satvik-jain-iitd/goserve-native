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
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";

export type DoorPaymentType = "upi_door" | "cash";

export interface DoorMethodItem {
  id: DoorPaymentType;
  label: string;
  sub: string | null;
}

export const DOOR_METHODS: DoorMethodItem[] = [
  {
    id: "upi_door",
    label: "UPI at the door",
    sub: "Scan the rider's QR with any UPI app",
  },
  {
    id: "cash",
    label: "Cash at the door",
    sub: null,
  },
];

export interface DoorPaymentMethodProps {
  selectedMethod: DoorPaymentType;
  onSelectMethod: (method: DoorPaymentType) => void;
  availableMethods?: DoorPaymentType[];
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * DoorPaymentMethod — Door payment selection matching origin/main:app/src/screens/BillScreen.tsx
 * Supports UPI at the door and Cash at the door. Nothing charged at order time.
 */
export const DoorPaymentMethod: React.FC<DoorPaymentMethodProps> = ({
  selectedMethod,
  onSelectMethod,
  availableMethods = ["upi_door", "cash"],
  style,
  testID = "door-payment-method",
}) => {
  const visibleMethods = DOOR_METHODS.filter((m) =>
    availableMethods.includes(m.id)
  );

  return (
    <View style={[styles.container, style]} testID={testID}>
      <Text style={styles.legend}>How you pay · nothing is charged now</Text>

      <View style={styles.optionsBlock}>
        {visibleMethods.map((method) => {
          const isSelected = selectedMethod === method.id;
          return (
            <TouchableOpacity
              key={method.id}
              onPress={() => onSelectMethod(method.id)}
              style={[styles.row, isSelected && styles.rowSelected]}
              activeOpacity={0.7}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
            >
              <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>

              <View style={styles.content}>
                <Text style={[styles.label, isSelected && styles.labelSelected]}>
                  {method.label}
                </Text>
                {method.sub && (
                  <Text style={styles.subText}>{method.sub}</Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.sm, // Square with small radius (6px)
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.12)",
    padding: 16,
    marginVertical: 10,
    ...Platform.select({
      web: {
        boxShadow: "0 2px 8px rgba(38, 53, 40, 0.04)",
      },
      default: {
        shadowColor: Palette.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 1,
      },
    }),
  },
  legend: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 11,
    fontWeight: "700",
    color: Palette.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  optionsBlock: {
    gap: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
    backgroundColor: Palette.cream,
  },
  rowSelected: {
    borderColor: Palette.deepGreen,
    backgroundColor: "#F3F7F2",
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: Radius.xs, // Square with small 4px radius, no circle
    borderWidth: 2,
    borderColor: Palette.muted,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  radioOuterSelected: {
    borderColor: Palette.deepGreen,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 2, // Square inner dot
    backgroundColor: Palette.deepGreen,
  },
  content: {
    flex: 1,
  },
  label: {
    ...Typography.body,
    fontSize: 14,
    fontWeight: "600",
    color: Palette.ink,
  },
  labelSelected: {
    color: Palette.deepGreen,
    fontWeight: "700",
  },
  subText: {
    ...Typography.caption,
    fontSize: 12,
    color: Palette.muted,
    marginTop: 2,
  },
});
