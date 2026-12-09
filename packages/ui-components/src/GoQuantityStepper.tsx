import React from "react";
import { View, Text, TouchableOpacity, ViewStyle, StyleProp } from "react-native";
import { useInk } from "./InkTheme";
import { controlsLayout } from "./InkControls";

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
  const { tokens } = useInk();
  const c = controlsLayout(tokens);
  // Web's .ui-step (parity pass 1): the theme's colours and web's numbers.
  return (
    <View style={[c.step as ViewStyle, style]} testID={testID}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onDecrement}
        disabled={noLess}
        style={[c.stepSign as ViewStyle, { borderRightWidth: 1, borderRightColor: tokens.color.mdOutlineVariant }, noLess && { opacity: 0.4 }]}
        testID={testID ? `${testID}-minus` : undefined}
        accessibilityRole="button"
        accessibilityLabel={`Less ${label}`.trim()}
        accessibilityState={{ disabled: noLess }}
      >
        <Text style={c.stepSignText}>−</Text>
      </TouchableOpacity>
      <View style={c.stepCount as ViewStyle} accessibilityLabel={`Quantity of ${label}`.trim()}>
        <Text style={c.stepCountText}>{quantity}</Text>
      </View>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onIncrement}
        disabled={noMore}
        style={[c.stepSign as ViewStyle, { borderLeftWidth: 1, borderLeftColor: tokens.color.mdOutlineVariant }, noMore && { opacity: 0.4 }]}
        testID={testID ? `${testID}-plus` : undefined}
        accessibilityRole="button"
        accessibilityLabel={`More ${label}`.trim()}
        accessibilityState={{ disabled: noMore }}
      >
        <Text style={c.stepSignText}>+</Text>
      </TouchableOpacity>
    </View>
  );
};
