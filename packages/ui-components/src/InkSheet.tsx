// Web's sheet (.ui-sheet and .ui-sheet-back, ui.css 95 to 98 and 478), for every app, Day and Night: a dimmed page, and a
// card rising from the foot with a 1 px line on top and 6 corners, 24 inside at the top and foot (the gesture bar
// added), 20 at the sides. Its big buttons sit 12 apart. Numbers measured as a phone draws them (state menu-far at 62d2cf4).
import React from "react";
import { Modal, Platform, Pressable, Text, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkButton, inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";
import { InkScrim } from "./InkGlass";
import { InkIcon, type InkIconName } from "./InkIcons";

export const sheetLayout = ({ color, size }: InkTokens) =>
  ({
    back: { flex: 1, justifyContent: "flex-end" },
    sheet: { maxHeight: "90%", paddingTop: 24, paddingHorizontal: size.gutter, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, borderTopLeftRadius: size.radiusS, borderTopRightRadius: size.radiusS, backgroundColor: color.card, gap: 12 },
    // a sheet's title: Bricolage 800 at 24 / 24, spacing -0.48
    title: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdOnSurface },
    // .ui-sheet-head (ui.css 97, 482): the title and a Close link in a 44 box, 16 above the next line (12 of it the sheet's gap)
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 4 },
    close: { minWidth: 44, minHeight: 44, paddingHorizontal: 8, alignItems: "center", justifyContent: "center" },
    closeText: { ...inkType("body", 400, 16, 23.2), color: color.mdPrimary, textDecorationLine: "underline" },
    // .ui-sheet-lead: 15, nothing above (the gap gives the room under it)
    lead: { ...inkType("body", 400, 15, 21.75), color: color.mdOnSurface },
    // web: .ui-sheet .ui-btn has 12 above it, on top of the sheet's 12 gap
    button: { marginTop: 12 },
    // the line under the buttons keeps one line of room (14 / 20.3), so the sheet never changes height
    note: { minHeight: 20.3, ...inkType("body", 400, 14, 20.3), textAlign: "center", color: color.textMuted },
  }) as const;

/** The room under a sheet's last line. Web: max(24, the safe area). Chrome on Android ends the page above the gesture bar,
 *  so there the 24 sits above the bar; an iPhone (viewport-fit=cover) gives the home bar's room, or 24 if that is less. */
export function sheetFoot(os: string, bottomInset: number): number {
  return os === "ios" ? Math.max(24, bottomInset) : 24 + bottomInset;
}

/** A sheet that rises from the foot. With onClose, a tap outside and the phone's Back close it; without, it must be answered. */
export const InkSheet: React.FC<{ label: string; onClose?: () => void; visible?: boolean; children: React.ReactNode; testID?: string }> = ({ label, onClose, visible = true, children, testID }) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const s = sheetLayout(tokens);
  return (
    <Modal transparent animationType="slide" visible={visible} statusBarTranslucent navigationBarTranslucent onRequestClose={onClose ?? (() => {})}>
      <Pressable style={s.back as ViewStyle} onPress={onClose} disabled={!onClose}>
        <InkScrim />
        <Pressable testID={testID} style={[s.sheet as ViewStyle, { paddingBottom: sheetFoot(Platform.OS, insets.bottom) }]} onPress={() => {}} accessibilityViewIsModal accessibilityLabel={label}>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export const InkSheetTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { tokens } = useInk();
  return <Text accessibilityRole="header" style={sheetLayout(tokens).title}>{children}</Text>;
};

/** Web's Sheet head: the title, and Close as a link at the right. */
export const InkSheetHead: React.FC<{ title: string; onClose: () => void; closeTestID?: string }> = ({ title, onClose, closeTestID }) => {
  const { tokens } = useInk();
  const s = sheetLayout(tokens);
  return (
    <View style={s.head as ViewStyle}>
      <Text accessibilityRole="header" style={[s.title, { flexShrink: 1 }]}>{title}</Text>
      <Pressable testID={closeTestID} accessibilityRole="button" onPress={onClose} style={s.close as ViewStyle}>
        <Text style={s.closeText}>Close</Text>
      </Pressable>
    </View>
  );
};

/** A big sheet button with web's 12 above it, and an optional icon before the words (20, as web's). */
export const InkSheetButton: React.FC<{ label: string; onPress: () => void; variant?: "primary" | "ghost"; icon?: InkIconName; disabled?: boolean; testID?: string }> = ({ label, onPress, variant = "primary", icon, disabled, testID }) => {
  const { tokens } = useInk();
  return <InkButton testID={testID} label={label} onPress={onPress} variant={variant} disabled={disabled} style={sheetLayout(tokens).button}
    icon={icon ? (c: string) => <InkIcon name={icon} size={20} color={c} /> : undefined} />;
};
