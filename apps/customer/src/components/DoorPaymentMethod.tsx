import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Palette, Radius, Typography, FontFamilies } from "@goserve/design-system";

export type DoorPaymentType = "upi_door" | "cash";

export interface DoorMethodItem {
  id: DoorPaymentType;
  label: string;
  sub: string | null;
}

// Web lib/doorMethods.ts: cash first, then UPI.
export const DOOR_METHODS: DoorMethodItem[] = [
  { id: "cash", label: "Cash at the door", sub: null },
  { id: "upi_door", label: "UPI at the door", sub: "Scan the rider's QR with any UPI app" },
];

export interface DoorPaymentMethodProps {
  selectedMethod: DoorPaymentType | null;
  onSelectMethod: (method: DoorPaymentType) => void;
  availableMethods?: DoorPaymentType[];
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// How you pay at the door: port of the .ui-pay fieldset of web origin/main:app/src/screens/BillScreen.tsx (ac13c7ab). Nothing is charged at order time.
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
    <View style={[styles.container, style]} testID={testID} accessibilityRole="radiogroup">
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
        {visibleMethods.length === 0 && <Text style={styles.subText}>You pay at the door.</Text>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.sm, // Square with small radius (6px)
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 16,
    marginTop: 16,
  },
  legend: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.muted,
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
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  rowSelected: {
    borderColor: Palette.deepGreen,
    backgroundColor: Palette.surfaceVariant,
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
