import React from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Platform,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoIcon } from "./GoIcon";

export interface GoBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export const GoBottomSheet: React.FC<GoBottomSheetProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  contentStyle,
  testID,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={[styles.sheetContainer, contentStyle]} testID={testID}>
              {/* Drag Handle Indicator */}
              <View style={styles.handleWrapper}>
                <View style={styles.handle} />
              </View>

              {/* Header */}
              {(title || subtitle) && (
                <View style={styles.header}>
                  <View style={styles.headerTextCol}>
                    {title && <Text style={styles.title}>{title}</Text>}
                    {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                  </View>
                  <TouchableOpacity
                    onPress={onClose}
                    style={styles.closeBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Close bottom sheet"
                  >
                    <GoIcon.Close size={16} color={Palette.ink} />
                  </TouchableOpacity>
                </View>
              )}

              {/* Body Content */}
              <View style={styles.body}>{children}</View>

              {/* Optional Fixed Footer */}
              {footer && <View style={styles.footer}>{footer}</View>}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(38, 53, 40, 0.45)",
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: Palette.white,
    borderTopLeftRadius: Radius.sm,
    borderTopRightRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Platform.OS === "ios" ? 34 : Spacing.md,
    maxHeight: "85%",
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
  },
  handleWrapper: {
    alignItems: "center",
    paddingVertical: 8,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: Palette.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    marginBottom: Spacing.sm,
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    ...Typography.titleMedium,
    color: Palette.ink,
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    ...Typography.caption,
    color: Palette.muted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 8,
  },
  closeBtnText: {
    fontSize: 16,
    color: Palette.muted,
    fontWeight: "700",
  },
  body: {
    marginVertical: Spacing.xs,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: Spacing.sm,
    marginTop: Spacing.sm,
  },
});
