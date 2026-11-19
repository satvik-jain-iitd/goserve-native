import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface CancelSheetProps {
  visible?: boolean;
  onClose?: () => void;
  onConfirmCancel?: (reason: string) => void;
}

const CANCEL_REASONS = [
  "Placed order by mistake",
  "Need to modify delivery address",
  "Want to change items or add more dishes",
  "ETA is longer than expected",
  "Other reason",
];

export const CancelSheet: React.FC<CancelSheetProps> = ({
  visible = false,
  onClose,
  onConfirmCancel,
}) => {
  const [selectedReason, setSelectedReason] = useState(0);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.sheetCard}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Text style={styles.title}>Cancel Order</Text>
          {onClose && (
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <GoIcon.Close size={18} color={Palette.ink} />
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.subtitle}>
          Full refund is guaranteed if cancelled before kitchen preparation starts.
        </Text>

        {/* Reason Selector */}
        <Text style={styles.sectionHeader}>SELECT A REASON:</Text>
        <View style={styles.reasonsList}>
          {CANCEL_REASONS.map((reason, idx) => {
            const isSelected = selectedReason === idx;
            return (
              <TouchableOpacity
                key={reason}
                style={[
                  styles.reasonRow,
                  isSelected && styles.reasonRowSelected,
                ]}
                onPress={() => setSelectedReason(idx)}
                activeOpacity={0.8}
              >
                {/* Square checkbox indicator */}
                <View
                  style={[
                    styles.radioSquare,
                    isSelected && styles.radioSquareSelected,
                  ]}
                >
                  {isSelected && <View style={styles.radioInnerSquare} />}
                </View>
                <Text
                  style={[
                    styles.reasonText,
                    isSelected && styles.reasonTextSelected,
                  ]}
                >
                  {reason}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Refund Policy Note */}
        <View style={styles.refundNote}>
          <GoIcon.Lightning size={16} color={Palette.forestGreen} style={{ marginRight: Spacing.sm }} />
          <Text style={styles.refundText}>
            Instant 100% refund will be credited back to your original payment method.
          </Text>
        </View>

        {/* Action Buttons (Strict Square Radius.sm = 6px) */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.keepOrderBtn}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.keepOrderBtnText}>Keep My Order</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.confirmCancelBtn}
            onPress={() => onConfirmCancel?.(CANCEL_REASONS[selectedReason])}
            activeOpacity={0.85}
          >
            <Text style={styles.confirmCancelBtnText}>Cancel Order</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheetCard: {
    backgroundColor: Palette.white,
    borderTopLeftRadius: Radius.sm, // Owner mandate: square 6px
    borderTopRightRadius: Radius.sm,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  title: {
    fontFamily: FontFamilies.display,
    fontSize: 18,
    fontWeight: "700",
    color: Palette.ink,
  },
  closeBtn: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    fontSize: 18,
    color: Palette.textMuted,
    fontWeight: "600",
  },
  subtitle: {
    fontFamily: FontFamilies.body,
    fontSize: 12.5,
    color: Palette.textMuted,
    marginBottom: 14,
    lineHeight: 17,
  },
  sectionHeader: {
    fontFamily: FontFamilies.mono,
    fontSize: 10,
    fontWeight: "700",
    color: Palette.textMuted,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  reasonsList: {
    gap: 6,
    marginBottom: 14,
  },
  reasonRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: "#F9FAF6",
    borderRadius: Radius.xs, // Square 4px
    borderWidth: 1,
    borderColor: "#E2E6DC",
    gap: 10,
  },
  reasonRowSelected: {
    backgroundColor: "#F0F5EB",
    borderColor: Palette.forestGreen,
  },
  radioSquare: {
    width: 16,
    height: 16,
    borderRadius: Radius.xs, // Square checkbox
    borderWidth: 1.5,
    borderColor: Palette.textMuted,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  radioSquareSelected: {
    borderColor: Palette.forestGreen,
  },
  radioInnerSquare: {
    width: 8,
    height: 8,
    borderRadius: 1,
    backgroundColor: Palette.forestGreen,
  },
  reasonText: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: Palette.ink,
    flex: 1,
  },
  reasonTextSelected: {
    fontWeight: "600",
    color: Palette.forestGreen,
  },
  refundNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#EEF5E6",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.xs,
    marginBottom: 16,
  },
  refundEmoji: {
    fontSize: 14,
  },
  refundText: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: "#2C5135",
    flex: 1,
    fontWeight: "600",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  keepOrderBtn: {
    flex: 1,
    height: 44,
    backgroundColor: Palette.forestGreen,
    borderRadius: Radius.sm, // Square-corner 6px
    alignItems: "center",
    justifyContent: "center",
  },
  keepOrderBtnText: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  confirmCancelBtn: {
    flex: 1,
    height: 44,
    backgroundColor: "#FFFFFF",
    borderRadius: Radius.sm, // Square-corner 6px
    borderWidth: 1.5,
    borderColor: Palette.error || "#D32F2F",
    alignItems: "center",
    justifyContent: "center",
  },
  confirmCancelBtnText: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    fontWeight: "700",
    color: Palette.error || "#D32F2F",
  },
});
