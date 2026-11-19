import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
  Platform,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";

export const NOTE_MAX = 200;

export interface DeliveryDetailsCardProps {
  phone: string;
  onChangePhone?: () => void;
  onUpdatePhone?: (phone: string) => void;
  addressText: string;
  farKm?: number | null;
  onChangeAddress: () => void;
  note: string;
  onChangeNote: (note: string) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * DeliveryDetailsCard — Contact Phone, Delivery Address, and Kitchen Note
 * Matches origin/main:app/src/screens/BillScreen.tsx (.ui-phone-row, PlaceRow, and .ui-field note)
 */
export const DeliveryDetailsCard: React.FC<DeliveryDetailsCardProps> = ({
  phone,
  onChangePhone,
  onUpdatePhone,
  addressText,
  farKm = null,
  onChangeAddress,
  note,
  onChangeNote,
  style,
  testID = "delivery-details-card",
}) => {
  const [isEditingPhone, setIsEditingPhone] = useState(false);

  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* 1. Rider Phone Row */}
      {isEditingPhone ? (
        <View style={styles.fieldBlock}>
          <Text style={styles.fieldLabel}>Phone number · the rider calls you on it</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.phoneInput}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="10 digit number"
              placeholderTextColor={Palette.muted}
              value={phone}
              onChangeText={(text) => onUpdatePhone?.(text.replace(/\D/g, ""))}
              autoFocus
            />
            <TouchableOpacity
              onPress={() => setIsEditingPhone(false)}
              style={styles.doneBtn}
            >
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Text style={styles.rowLabel}>The rider calls you on</Text>
            <Text style={styles.monoValue}>{phone || "Add phone"}</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              if (onChangePhone) {
                onChangePhone();
              } else {
                setIsEditingPhone(true);
              }
            }}
            style={styles.changeBtn}
            accessibilityLabel="Change phone number"
          >
            <Text style={styles.changeText}>Change</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.solidDivider} />

      {/* 2. Deliver To Address Row (PlaceRow) */}
      <View style={styles.row}>
        <View style={styles.rowLeft}>
          <Text style={styles.rowLabel}>
            {farKm != null
              ? `${farKm} km from your current location`
              : "Deliver to"}
          </Text>
          <Text style={styles.addressValue} numberOfLines={2}>
            {addressText.trim() || "Not set yet"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onChangeAddress}
          style={styles.changeBtn}
          accessibilityLabel="Change address"
        >
          <Text style={styles.changeText}>Change</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.solidDivider} />

      {/* 3. Note for the Kitchen */}
      <View style={styles.fieldBlock}>
        <Text style={styles.fieldLabel}>Note for the kitchen (optional)</Text>
        <TextInput
          style={styles.noteInput}
          multiline
          numberOfLines={2}
          maxLength={NOTE_MAX}
          placeholder="e.g. less spicy, no onion"
          placeholderTextColor={Palette.muted}
          value={note}
          onChangeText={onChangeNote}
        />
        <View style={styles.counterRow}>
          <Text style={styles.counterText}>
            {note.length} / {NOTE_MAX}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.sm, // Square with small radius (6px)
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.12)",
    padding: 16,
    marginVertical: 10,
    ...Platform.select({
      web: {
        boxShadow: "0 2px 8px rgba(38, 53, 40, 0.04)",
      },
      default: {
        shadowColor: Palette.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 1,
      },
    }),
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  rowLeft: {
    flex: 1,
    marginRight: 12,
  },
  rowLabel: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 11,
    fontWeight: "700",
    color: Palette.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  monoValue: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 15,
    fontWeight: "700",
    color: Palette.ink,
  },
  addressValue: {
    ...Typography.body,
    fontSize: 14,
    color: Palette.ink,
    lineHeight: 18,
    fontWeight: "500",
  },
  changeBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radius.sm, // Owner rule: square with small radius (6px), no circular pill
    backgroundColor: "rgba(38, 53, 40, 0.06)",
  },
  changeText: {
    fontSize: 13,
    fontWeight: "700",
    color: Palette.deepGreen,
  },
  solidDivider: {
    height: 1,
    backgroundColor: "rgba(38, 53, 40, 0.08)",
    marginVertical: 12,
  },
  fieldBlock: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Palette.muted,
  },
  inputRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  phoneInput: {
    flex: 1,
    height: 42,
    backgroundColor: Palette.cream,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.18)",
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 15,
    fontWeight: "600",
    color: Palette.ink,
  },
  doneBtn: {
    backgroundColor: Palette.deepGreen,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.sm,
  },
  doneBtnText: {
    color: Palette.cream,
    fontSize: 13,
    fontWeight: "700",
  },
  noteInput: {
    backgroundColor: Palette.cream,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.18)",
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: Palette.ink,
    minHeight: 52,
    textAlignVertical: "top",
  },
  counterRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 2,
  },
  counterText: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 11,
    color: Palette.muted,
  },
});
