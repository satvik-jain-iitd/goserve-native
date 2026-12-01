// Who and where on the Bill: port of the .ui-form rows of web origin/main:app/src/screens/BillScreen.tsx (ac13c7ab).
// The phone (a saved row with Change, or the field), the place as words with Change, and one note for the kitchen.
// Owner rule over web: no km for the customer, so the place row is always named "Serving at" (web prints "N km from your current location" when far).
import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";

export const NOTE_MAX = 200;
export const isPhone = (text: string): boolean => /^[6-9]\d{9}$/.test(text); // web lib/profile.ts

export interface DeliveryDetailsCardProps {
  phone: string;
  savedPhone?: string | null; // the phone kept on the account
  onPhone: (phone: string) => void;
  phoneRef?: React.ComponentProps<typeof TextInput>["ref"];
  addressText: string;
  onChangeAddress: () => void;
  note: string;
  onChangeNote: (note: string) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const DeliveryDetailsCard: React.FC<DeliveryDetailsCardProps> = ({
  phone, savedPhone = null, onPhone, phoneRef, addressText, onChangeAddress, note, onChangeNote, style, testID = "delivery-details-card",
}) => {
  const [changing, setChanging] = useState(false); // Change turns the saved row into the field, in place
  const savedRow = !!savedPhone && isPhone(savedPhone) && phone === savedPhone && !changing;
  return (
    <View style={[s.card, style]} testID={testID}>
      {savedRow ? (
        <View style={s.row}>
          <View style={s.rowMain}><Text style={s.small}>The rider calls you on</Text><Text style={[s.value, s.mono]}>{phone}</Text></View>
          <TouchableOpacity style={s.change} onPress={() => setChanging(true)} accessibilityRole="button" accessibilityLabel="Change phone number"><Text style={s.changeText}>Change</Text></TouchableOpacity>
        </View>
      ) : (
        <View style={s.field}>
          <Text style={s.label}>Phone number · the rider calls you on it</Text>
          <TextInput ref={phoneRef} style={[s.input, s.mono]} keyboardType="number-pad" maxLength={10} placeholder="10 digit number" placeholderTextColor={Palette.muted}
            value={phone} onChangeText={(t) => onPhone(t.replace(/\D/g, ""))} autoFocus={changing} autoComplete="tel" accessibilityLabel="Phone number" testID="bill-phone" />
        </View>
      )}
      <View style={s.line} />
      <View style={s.row} accessibilityLabel="Serving at">
        <View style={s.rowMain}><Text style={s.small}>Serving at</Text><Text style={s.value}>{addressText.trim() || "Not set yet"}</Text></View>
        <TouchableOpacity style={s.change} onPress={onChangeAddress} accessibilityRole="button" accessibilityLabel="Change address"><Text style={s.changeText}>Change</Text></TouchableOpacity>
      </View>
      <View style={s.line} />
      <View style={s.field}>
        <Text style={s.label}>Note for the kitchen (optional)</Text>
        <TextInput style={[s.input, s.note]} multiline numberOfLines={2} maxLength={NOTE_MAX} placeholder="e.g. less spicy, no onion" placeholderTextColor={Palette.muted}
          value={note} onChangeText={onChangeNote} accessibilityLabel="Note for the kitchen" />
        <Text style={[s.small, s.count]}>{note.length} / {NOTE_MAX}</Text>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  card: { backgroundColor: Palette.surface, borderRadius: Radius.sm, borderWidth: 1, borderColor: Palette.border, padding: Spacing.base, marginTop: Spacing.base },
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  rowMain: { flex: 1 },
  small: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.muted },
  value: { ...Typography.body, color: Palette.ink, marginTop: 2 },
  mono: { fontFamily: FontFamilies.mono },
  change: { minHeight: 44, justifyContent: "center", paddingHorizontal: Spacing.sm },
  changeText: { ...Typography.bodyMedium, color: Palette.forestGreen },
  line: { height: 1, backgroundColor: Palette.border, marginVertical: Spacing.md },
  field: { gap: Spacing.xs },
  label: { ...Typography.bodySmall, color: Palette.muted },
  // A field has the colour of the sheet it sits on (white card, white field).
  input: { minHeight: 44, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, fontSize: 15, color: Palette.ink },
  note: { minHeight: 56, paddingVertical: Spacing.sm, textAlignVertical: "top" },
  count: { textAlign: "right" },
});
