import React from "react";
import { View, Text, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoButton } from "./GoButton";
import { GoIcon } from "./GoIcon";

export interface GoEmptyStateProps {
  emoji?: string;
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionTitle?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const GoEmptyState: React.FC<GoEmptyStateProps> = ({
  emoji,
  icon,
  title,
  description,
  actionTitle,
  onAction,
  style,
  testID,
}) => {
  return (
    <View style={[styles.container, style]} testID={testID}>
      <View style={styles.iconCircle}>
        {icon ? (
          icon
        ) : emoji ? (
          <Text style={styles.emoji}>{emoji}</Text>
        ) : (
          <GoIcon.CurryBowl size={36} color={Palette.forestGreen} />
        )}
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      {actionTitle && onAction && (
        <GoButton
          title={actionTitle}
          onPress={onAction}
          variant="primary"
          size="md"
          style={styles.actionBtn}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Palette.sage,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  emoji: {
    fontSize: 32,
  },
  title: {
    ...Typography.titleMedium,
    color: Palette.ink,
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  description: {
    ...Typography.bodyMedium,
    color: Palette.muted,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: Spacing.lg,
    maxWidth: 280,
  },
  actionBtn: {
    minWidth: 160,
  },
});
