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
    const sizeStyle: ViewStyle =
      size === "sm"
        ? { paddingVertical: Spacing.xs, paddingHorizontal: Spacing.sm, minHeight: 36 }
        : size === "lg"
        ? { paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg, minHeight: 52 }
        : { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, minHeight: 44 };

    const variantStyle: ViewStyle =
      variant === "secondary"
        ? { backgroundColor: Palette.sage }
        : variant === "outline"
        ? { backgroundColor: "transparent", borderWidth: 1.5, borderColor: Palette.deepGreen }
        : variant === "ghost"
        ? { backgroundColor: "transparent" }
        : variant === "danger"
        ? { backgroundColor: Palette.errorFill }
        : { backgroundColor: Palette.deepGreen };

    return {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: Radius.sm, // Owner rule: square-shaped with small radius (6px), no circular pills
      ...sizeStyle,
      ...variantStyle,
      ...(disabled || loading ? { opacity: 0.55 } : {}),
    };
  };

  const getTextStyle = (): TextStyle => {
    const fontSize = size === "sm" ? 13 : size === "lg" ? 17 : 15;
    const color =
      variant === "secondary"
        ? Palette.ink
        : variant === "outline" || variant === "ghost"
        ? Palette.deepGreen
        : Palette.white;

    return {
      ...Typography.bodyMedium,
      fontWeight: "700",
      textAlign: "center",
      fontSize,
      color,
    };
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
