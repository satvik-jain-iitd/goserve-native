import React from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Switch,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoIcon } from "./GoIcon";

export interface GoInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  showVegToggle?: boolean;
  vegOnly?: boolean;
  onVegToggle?: (val: boolean) => void;
  onClear?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const GoInput: React.FC<GoInputProps> = ({
  value,
  onChangeText,
  placeholder = "Search dal, thali, paratha...",
  showVegToggle = false,
  vegOnly = false,
  onVegToggle,
  onClear,
  style,
  testID,
}) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.inputWrapper}>
        <GoIcon.Search size={18} color={Palette.forestGreen} style={{ marginLeft: Spacing.sm }} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Palette.muted}
          style={styles.textInput}
          testID={testID}
          returnKeyType="search"
          clearButtonMode="never"
        />
        {value.length > 0 && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onClear ? onClear : () => onChangeText("")}
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <GoIcon.Close size={16} color={Palette.muted} />
          </TouchableOpacity>
        )}
      </View>

      {showVegToggle && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onVegToggle && onVegToggle(!vegOnly)}
          style={[styles.vegBadge, vegOnly && styles.vegBadgeActive]}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: vegOnly }}
          accessibilityLabel="Vegetarian food only filter"
        >
          <View style={styles.vegIndicatorOuter}>
            <View style={styles.vegIndicatorInner} />
          </View>
          <Text style={[styles.vegBadgeText, vegOnly && styles.vegBadgeTextActive]}>
            VEG
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  inputWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Square 6px
    borderWidth: 1,
    borderColor: Palette.deepGreen,   // CR-0010: the outlined button's edge (GoButton outline)
    paddingHorizontal: Spacing.sm,
    height: 44,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 14,
    paddingVertical: 0,
  },
  clearButton: {
    padding: 6,
  },
  clearText: {
    color: Palette.muted,
    fontSize: 13,
    fontWeight: "700",
  },
  vegBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.deepGreen,   // CR-0010: the outlined button's edge (GoButton outline)
    borderRadius: Radius.sm, // Square 6px
    paddingHorizontal: 10,
    height: 44,
    marginLeft: Spacing.xs,
  },
  vegBadgeActive: {
    borderColor: Palette.vegGreen,
    backgroundColor: "rgba(29, 138, 59, 0.08)",
  },
  vegIndicatorOuter: {
    width: 12,
    height: 12,
    borderWidth: 1.5,
    borderColor: Palette.vegGreen,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 5,
  },
  vegIndicatorInner: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Palette.vegGreen,
  },
  vegBadgeText: {
    ...Typography.caption,
    fontWeight: "800",
    fontSize: 11,
    color: Palette.muted,
  },
  vegBadgeTextActive: {
    color: Palette.vegGreen,
  },
});
