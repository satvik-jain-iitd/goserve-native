import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoBottomSheet, GoButton, GoIcon } from "@goserve/ui-components";

export interface PaymentFailureModalProps {
  visible: boolean;
  onClose: () => void;
  onRetry: () => void;
  onSelectCod: () => void;
}

export const PaymentFailureModal: React.FC<PaymentFailureModalProps> = ({
  visible,
  onClose,
  onRetry,
  onSelectCod,
}) => {
  return (
    <GoBottomSheet
      visible={visible}
      onClose={onClose}
      title="Payment didn't go through"
      subtitle="No money was deducted from your account"
      footer={
        <View style={styles.footerCol}>
          <GoButton
            title="Retry Payment"
            onPress={onRetry}
            variant="primary"
            size="lg"
            style={styles.actionBtn}
          />
          <GoButton
            title="Pay via Cash on Delivery"
            onPress={onSelectCod}
            variant="outline"
            size="md"
            style={styles.secondaryBtn}
          />
        </View>
      }
    >
      <View style={styles.content}>
        <View style={styles.alertBox}>
          <GoIcon.ShieldCheck size={24} color={Palette.forestGreen} style={{ marginRight: Spacing.sm }} />
          <View style={styles.alertTextWrapper}>
            <Text style={styles.alertTitle}>Your funds are safe</Text>
            <Text style={styles.alertDesc}>
              The UPI network or bank server timed out before confirming the transaction. If any amount was debited, it will automatically reverse within 24 hours.
            </Text>
          </View>
        </View>

        <Text style={styles.promptText}>
          You can retry with your UPI app, try a different payment method, or pay with Cash on Delivery when your hot meal arrives.
        </Text>
      </View>
    </GoBottomSheet>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingVertical: Spacing.sm,
  },
  alertBox: {
    flexDirection: "row",
    backgroundColor: "rgba(69, 101, 78, 0.08)",
    borderRadius: Radius.sm, // Square 6px
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  alertIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  alertTextWrapper: {
    flex: 1,
  },
  alertTitle: {
    ...Typography.bodyMedium,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 14,
  },
  alertDesc: {
    ...Typography.bodySmall,
    color: Palette.ink,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 3,
  },
  promptText: {
    ...Typography.bodyMedium,
    color: Palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  footerCol: {
    gap: 8,
  },
  actionBtn: {
    width: "100%",
  },
  secondaryBtn: {
    width: "100%",
  },
});
