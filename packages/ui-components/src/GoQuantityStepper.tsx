import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { Palette, Radius, FontFamilies } from "@goserve/design-system";

export interface GoQuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  min?: number;
  max?: number;
  /** Kept for old callers. There is one stepper size: 44 px tall. */
  size?: "sm" | "md";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Kept for old callers. There is no "ADD" button any more. */
  addLabel?: string;
  /** The dish name, read out by screen readers (web: "Less X", "Quantity of X", "More X"). */
  label?: string;
  testID?: string;
}

// The one dish stepper (web `Stepper`, .ui-step): minus, count, plus in one box, 44 px tall, each part 44 px wide.
// At the lowest count the minus is disabled, never hidden.
export const GoQuantityStepper: React.FC<GoQuantityStepperProps> = ({
  quantity,
  onIncrement,
  onDecrement,
  min = 0,
  max = 20,
  disabled = false,
  style,
  label = "",
  testID,
}) => {
  const noLess = disabled || quantity <= min;
  const noMore = disabled || quantity >= max;
  return (
    <View style={[styles.box, style]} testID={testID}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onDecrement}
        disabled={noLess}
        style={[styles.part, styles.minus, noLess && styles.off]}
        testID={testID ? `${testID}-minus` : undefined}
        accessibilityRole="button"
        accessibilityLabel={`Less ${label}`.trim()}
        accessibilityState={{ disabled: noLess }}
      >
        <Text style={styles.sign}>−</Text>
      </TouchableOpacity>
      <View style={styles.count} accessibilityLabel={`Quantity of ${label}`.trim()}>
        <Text style={styles.countText}>{quantity}</Text>
      </View>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onIncrement}
        disabled={noMore}
        style={[styles.part, styles.plus, noMore && styles.off]}
        testID={testID ? `${testID}-plus` : undefined}
        accessibilityRole="button"
        accessibilityLabel={`More ${label}`.trim()}
        accessibilityState={{ disabled: noMore }}
      >
        <Text style={styles.sign}>+</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "stretch",
    alignSelf: "flex-start",
    height: 44,
    borderWidth: 1,
    borderColor: Palette.outline,
    borderRadius: Radius.sm,
    backgroundColor: Palette.surface,
    overflow: "hidden",
  },
  part: { width: 44, alignItems: "center", justifyContent: "center" },
  minus: { borderRightWidth: 1, borderRightColor: Palette.outlineVariant },
  plus: { borderLeftWidth: 1, borderLeftColor: Palette.outlineVariant },
  off: { opacity: 0.4 },
  sign: { color: Palette.primary, fontSize: 18, lineHeight: 22 },
  count: { minWidth: 44, alignItems: "center", justifyContent: "center" },
  countText: { fontFamily: FontFamilies.mono, fontSize: 15, color: Palette.ink },
});
