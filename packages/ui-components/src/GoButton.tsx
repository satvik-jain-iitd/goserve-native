import React from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
  Platform,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";

export type GoButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type GoButtonSize = "sm" | "md" | "lg";

export interface GoButtonProps {
  title: string;
  onPress: () => void;
  variant?: GoButtonVariant;
  size?: GoButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
}

export const GoButton: React.FC<GoButtonProps> = ({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  icon,
  iconPosition = "left",
  style,
  textStyle,
  testID,
}) => {
  const getContainerStyle = (): ViewStyle => {
    const base: ViewStyle = {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: Radius.lg,
    };

    // Size
    switch (size) {
      case "sm":
        base.paddingVertical = Spacing.xs;
        base.paddingHorizontal = Spacing.sm;
        base.minHeight = 36;
        break;
      case "lg":
        base.paddingVertical = Spacing.md;
        base.paddingHorizontal = Spacing.lg;
        base.minHeight = 52;
        break;
      case "md":
      default:
        base.paddingVertical = Spacing.sm;
        base.paddingHorizontal = Spacing.md;
        base.minHeight = 44; // WCAG 44px minimum touch target
        break;
    }

    // Variant
    switch (variant) {
      case "secondary":
        base.backgroundColor = Palette.sage;
        break;
      case "outline":
        base.backgroundColor = "transparent";
        base.borderWidth = 1.5;
        base.borderColor = Palette.deepGreen;
        break;
      case "ghost":
        base.backgroundColor = "transparent";
        break;
      case "danger":
        base.backgroundColor = Palette.error;
        break;
      case "primary":
      default:
        base.backgroundColor = Palette.deepGreen;
        break;
    }

    if (disabled || loading) {
      base.opacity = 0.55;
    }

    return base;
  };

  const getTextStyle = (): TextStyle => {
    const base: TextStyle = {
      ...Typography.bodyMedium,
      fontWeight: "700",
      textAlign: "center",
    };

    switch (size) {
      case "sm":
        base.fontSize = 13;
        break;
      case "lg":
        base.fontSize = 17;
        break;
      case "md":
      default:
        base.fontSize = 15;
        break;
    }

    switch (variant) {
      case "secondary":
        base.color = Palette.ink;
        break;
      case "outline":
      case "ghost":
        base.color = Palette.deepGreen;
        break;
      case "danger":
      case "primary":
      default:
        base.color = Palette.white;
        break;
    }

    return base;
  };

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      disabled={disabled || loading}
      style={[getContainerStyle(), style]}
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === "outline" || variant === "ghost" ? Palette.deepGreen : Palette.white}
        />
      ) : (
        <>
          {icon && iconPosition === "left" && <>{icon}</>}
          <Text style={[getTextStyle(), icon && iconPosition === "left" ? { marginLeft: 8 } : undefined, icon && iconPosition === "right" ? { marginRight: 8 } : undefined, textStyle]}>
            {title}
          </Text>
          {icon && iconPosition === "right" && <>{icon}</>}
        </>
      )}
    </TouchableOpacity>
  );
};
