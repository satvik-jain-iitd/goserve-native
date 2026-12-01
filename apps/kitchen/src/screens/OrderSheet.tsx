import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Modal,
  Platform,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { NoteBand } from "@goserve/ui-components";
import { Order } from "@goserve/domain-models";
import { formatTime } from "@goserve/shared-utils";

export const MIN_REASON = 20; // web app/src/lib/orders.ts

const DECLINE_CHIPS: [string, string][] = [
  ["Out of an ingredient", "We are out of an ingredient tonight, so this dish cannot be made."],
  ["Too many orders right now", "We have too many orders right now and cannot take this one in time."],
  ["Closing early today", "We are closing early today and cannot take new orders."],
];

export interface OrderSheetProps {
  order: Order | null;
  visible: boolean;
  busy?: boolean;
  error?: string | null;
  onAccept: (order: Order) => void;
  onDecline: (order: Order, reason: string) => Promise<string | null>;
  onClose: () => void;
  testID?: string;
}

/**
 * OrderSheet: 1:1 Canonical Kitchen Ticket Decision Modal
 * Source: origin/main:app/src/screens/OrderSheet.tsx (Board K3/K4)
 * - State 1: Ticket lines review with Accept & Decline buttons
 * - State 2: Decline reason editor with pre-set chips (#934) and minimum 10 char enforcement
 */
export const OrderSheet: React.FC<OrderSheetProps> = ({
  order,
  visible,
  busy = false,
  error = null,
  onAccept,
  onDecline,
  onClose,
  testID = "order-sheet",
}) => {
  const [deciding, setDeciding] = useState(false);
  const [reason, setReason] = useState("");
  const [declineError, setDeclineError] = useState<string | null>(null);

  if (!order || !visible) return null;

  const orderNo = order.displayId || order.id.slice(0, 6).toUpperCase();
  const timeStr = formatTime(order.createdAt);
  const isReasonValid = reason.trim().length >= MIN_REASON;

  const handleDeclineConfirm = async () => {
    if (!isReasonValid) return;
    const err = await onDecline(order, reason.trim());
    if (err) {
      setDeclineError(err);
    } else {
      setDeciding(false);
      setReason("");
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      testID={testID}
    >
      <View style={styles.modalBackdrop}>
        <TouchableOpacity
          style={styles.backdropTouch}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.sheetContainer}>
          {/* Header Drag Pill */}
          <View style={styles.dragPill} />

          {!deciding ? (
            /* State 1: Ticket Line Items & Decision (Board K3) */
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.sheetHead}>
                <Text style={styles.sheetTitle}>No. {orderNo}</Text>
                <Text style={styles.sheetWhen}>Placed {timeStr}</Text>
              </View>

              {/* Line Items (Quantity x Name only, no prices for cook) */}
              <View style={styles.linesBlock}>
                {order.items.map((item, idx) => (
                  <View key={item.id || idx} style={styles.itemLine}>
                    <Text style={styles.itemQty}>{item.quantity} ×</Text>
                    <Text style={styles.itemName}>{item.name}</Text>
                  </View>
                ))}
              </View>

              {/* Customer Special Instructions */}
              {order.address?.landmark ? (
                <NoteBand text={order.address.landmark} />
              ) : null}

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* Action Buttons */}
              <View style={styles.actionsContainer}>
                <TouchableOpacity
                  style={[styles.acceptButton, busy && styles.disabledButton]}
                  onPress={() => onAccept(order)}
                  disabled={busy}
                  activeOpacity={0.88}
                  testID="sheet-accept-button"
                  accessibilityRole="button"
                  accessibilityLabel={`Accept ${orderNo}`}
                >
                  <Text style={styles.acceptButtonText}>Accept</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.declineOutlineButton}
                  onPress={() => setDeciding(true)}
                  activeOpacity={0.75}
                  testID="sheet-decline-button"
                  accessibilityRole="button"
                  accessibilityLabel="Decline, with a reason"
                >
                  <Text style={styles.declineOutlineText}>Decline, with a reason</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          ) : (
            /* State 2: Decline Reason Editor (#934, Board K3-OrderDecline) */
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.sheetHead}>
                <Text style={styles.sheetTitle}>Can't take No. {orderNo}?</Text>
                <Text style={styles.sheetWhen}>Placed {timeStr}</Text>
              </View>

              <Text style={styles.leadText}>
                Tell the customer why. They read these exact words on their phone, so write a full sentence.
              </Text>

              <Text style={styles.kickerLabel}>Reason</Text>
              <TextInput
                style={styles.textArea}
                multiline
                numberOfLines={3}
                placeholder="Write customer-facing reason..."
                placeholderTextColor={Palette.textMuted}
                value={reason}
                onChangeText={setReason}
                testID="decline-reason-input"
              />

              <View style={styles.charCountRow}>
                <Text style={styles.charCount}>{reason.trim().length} characters</Text>
                <Text style={styles.charCount}>at least {MIN_REASON}</Text>
              </View>

              {/* Fast Fill Reason Chips */}
              <View style={styles.chipsRow}>
                {DECLINE_CHIPS.map(([chipLabel, sentence]) => (
                  <TouchableOpacity
                    key={chipLabel}
                    style={styles.chipButton}
                    onPress={() => setReason(sentence)}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.chipText}>{chipLabel}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {declineError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{declineError}</Text>
                </View>
              ) : null}

              {/* Confirm Actions */}
              <View style={styles.actionsContainer}>
                <TouchableOpacity
                  style={[
                    styles.dangerButton,
                    (!isReasonValid || busy) && styles.disabledButton,
                  ]}
                  onPress={handleDeclineConfirm}
                  disabled={!isReasonValid || busy}
                  activeOpacity={0.88}
                  testID="confirm-decline-button"
                  accessibilityRole="button"
                >
                  <Text style={styles.dangerButtonText}>Decline this order</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.ghostButton}
                  onPress={() => setDeciding(false)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.ghostButtonText}>Back to the order</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.footNotice}>
                Under {MIN_REASON} characters the red button stays asleep
              </Text>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "flex-end",
  },
  backdropTouch: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: "#FDFCFA",
    borderTopLeftRadius: Radius.md,
    borderTopRightRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingTop: 12,
    paddingBottom: Spacing.xl,
    maxHeight: "85%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  dragPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D2D6CC",
    alignSelf: "center",
    marginBottom: 12,
  },
  sheetHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E6DC",
    paddingBottom: 8,
    marginBottom: 16,
  },
  sheetTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.ink,
  },
  sheetWhen: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.textMuted,
  },
  linesBlock: {
    marginBottom: 16,
    gap: 8,
  },
  itemLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  itemQty: {
    fontFamily: FontFamilies.mono,
    fontSize: 18,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  itemName: {
    fontFamily: FontFamilies.display,
    fontSize: 18,
    fontWeight: "600",
    color: Palette.ink,
  },
  leadText: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.textMuted,
    lineHeight: 20,
    marginBottom: 12,
  },
  kickerLabel: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
    textTransform: "uppercase",
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  textArea: {
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    borderRadius: Radius.sm,
    padding: 10,
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.ink,
    minHeight: 70,
    textAlignVertical: "top",
    backgroundColor: "#FFFFFF",
  },
  charCountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
    marginBottom: 12,
  },
  charCount: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  chipButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: "rgba(69, 101, 78, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(69, 101, 78, 0.2)",
  },
  chipText: {
    fontFamily: FontFamilies.body,
    fontSize: 12,
    color: Palette.forestGreen,
    fontWeight: "600",
  },
  actionsContainer: {
    gap: 10,
    marginTop: 10,
  },
  acceptButton: {
    width: "100%",
    height: 48,
    backgroundColor: Palette.forestGreen,
    borderRadius: Radius.sm,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: Palette.forestGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  acceptButtonText: {
    fontFamily: FontFamilies.display,
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  declineOutlineButton: {
    width: "100%",
    height: 48,
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#BA1A1A",
    borderRadius: Radius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  declineOutlineText: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "600",
    color: "#BA1A1A",
  },
  dangerButton: {
    width: "100%",
    height: 48,
    backgroundColor: "#BA1A1A",
    borderRadius: Radius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  dangerButtonText: {
    fontFamily: FontFamilies.display,
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  ghostButton: {
    width: "100%",
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  ghostButtonText: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.textMuted,
  },
  footNotice: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
    textAlign: "center",
    marginTop: 8,
  },
  errorBox: {
    backgroundColor: "#FDF2F2",
    borderWidth: 1,
    borderColor: "#F87171",
    borderRadius: Radius.sm,
    padding: 8,
    marginVertical: 8,
  },
  errorText: {
    fontFamily: FontFamilies.body,
    fontSize: 12,
    color: "#B91C1C",
    textAlign: "center",
  },
  disabledButton: {
    opacity: 0.5,
  },
});
