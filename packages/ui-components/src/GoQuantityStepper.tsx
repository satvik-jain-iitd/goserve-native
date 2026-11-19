import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";

export interface GoQuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  min?: number;
  max?: number;
  size?: "sm" | "md";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  addLabel?: string;
  testID?: string;
}

export const GoQuantityStepper: React.FC<GoQuantityStepperProps> = ({
  quantity,
  onIncrement,
  onDecrement,
  min = 0,
  max = 20,
  size = "md",
  disabled = false,
  style,
  addLabel = "ADD",
  testID,
}) => {
  const isSmall = size === "sm";

  if (quantity === 0) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onIncrement}
        disabled={disabled}
        style={[
          styles.addButton,
          isSmall && styles.addButtonSmall,
          disabled && styles.disabled,
          style,
        ]}
        testID={testID ? `${testID}-add` : undefined}
        accessibilityRole="button"
        accessibilityLabel={`Add ${addLabel}`}
      >
        <Text style={[styles.addButtonText, isSmall && styles.addButtonTextSmall]}>
          + {addLabel}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View
      style={[
        styles.stepperContainer,
        isSmall && styles.stepperContainerSmall,
        disabled && styles.disabled,
        style,
      ]}
      testID={testID}
      accessibilityRole="spinbutton"
      accessibilityValue={{ now: quantity, min, max }}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onDecrement}
        disabled={disabled}
        style={[styles.stepperButton, isSmall && styles.stepperButtonSmall]}
        testID={testID ? `${testID}-minus` : undefined}
        accessibilityRole="button"
        accessibilityLabel="Decrease quantity"
      >
        <Text style={[styles.stepperButtonText, isSmall && styles.stepperButtonTextSmall]}>−</Text>
      </TouchableOpacity>

      <View style={styles.quantityContainer}>
        <Text style={[styles.quantityText, isSmall && styles.quantityTextSmall]}>
          {quantity}
        </Text>
      </View>

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onIncrement}
        disabled={disabled || quantity >= max}
        style={[styles.stepperButton, isSmall && styles.stepperButtonSmall]}
        testID={testID ? `${testID}-plus` : undefined}
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
      >
        <Text style={[styles.stepperButtonText, isSmall && styles.stepperButtonTextSmall]}>+</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  addButton: {
    backgroundColor: Palette.white,
    borderColor: Palette.deepGreen,
    borderWidth: 1.5,
    borderRadius: Radius.sm, // Square-shaped with small radius (6px)
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 72,
    minHeight: 34,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  addButtonSmall: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    minWidth: 58,
    minHeight: 28,
  },
  addButtonText: {
    ...Typography.bodyMedium,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 13,
    letterSpacing: 0.5,
  },
  addButtonTextSmall: {
    fontSize: 11,
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.deepGreen,
    borderRadius: Radius.sm, // Square-shaped with small radius (6px)
    overflow: "hidden",
    minWidth: 84,
    minHeight: 34,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  stepperContainerSmall: {
    minWidth: 70,
    minHeight: 28,
  },
  stepperButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    minWidth: 28,
  },
  stepperButtonSmall: {
    minWidth: 22,
    paddingVertical: 2,
  },
  stepperButtonText: {
    color: Palette.white,
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 20,
  },
  stepperButtonTextSmall: {
    fontSize: 14,
    lineHeight: 16,
  },
  quantityContainer: {
    minWidth: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityText: {
    ...Typography.price,
    color: Palette.white,
    fontSize: 14,
    fontWeight: "800",
  },
  quantityTextSmall: {
    fontSize: 12,
  },
  disabled: {
    opacity: 0.5,
  },
});
