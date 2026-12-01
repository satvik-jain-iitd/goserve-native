// Port of web AdminSettings (story 1832): a short list; each row says its state and opens its own screen.
import React from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { Palette, Spacing, FontFamilies } from "@goserve/design-system";

export type SettingsView = "pay" | "offers" | "fees" | "rider" | "login" | "handover" | "support" | "rules" | "sim" | "ops" | "health";
const ROWS: { key: SettingsView | "feedback"; title: string }[] = [
  { key: "pay", title: "Payment methods" }, { key: "offers", title: "Offers" }, { key: "fees", title: "Fees and discounts" }, { key: "rider", title: "Rider app" },
  { key: "login", title: "Login" }, { key: "handover", title: "Hand-over codes" }, { key: "support", title: "Support" }, { key: "rules", title: "Rider rules" },
  { key: "sim", title: "Simulator" }, { key: "ops", title: "Ops" }, { key: "health", title: "Health" }, { key: "feedback", title: "Send feedback" },
];
export const settingsTitle = (v: SettingsView) => ROWS.find((r) => r.key === v)!.title;

export interface AdminSettingsProps {
  onOpen: (v: SettingsView) => void;
  onFeedback?: () => void;
  onSignOut?: () => void;
  me: { first: string; email: string | null } | null;
  /** State line per row, read by the parent; a row with no line prints none. */
  lines?: Partial<Record<SettingsView, string>>;
  testID?: string;
}

export function AdminSettings({ onOpen, onFeedback, onSignOut, me, lines = {}, testID = "admin-settings" }: AdminSettingsProps) {
  return (
    <ScrollView testID={testID} style={s.scroll} contentContainerStyle={s.pad}>
      {ROWS.map((r) => {
        const sub = r.key === "feedback" ? undefined : lines[r.key];
        return (
          <TouchableOpacity key={r.key} testID={`settings-row-${r.key}`} accessibilityRole="button" style={s.row}
            onPress={() => (r.key === "feedback" ? onFeedback?.() : onOpen(r.key))}>
            <View style={s.label}>
              <Text style={s.title}>{r.title}</Text>
              {sub ? <Text style={s.sub}>{sub}</Text> : null}
            </View>
            <Text style={s.go}>›</Text>
          </TouchableOpacity>
        );
      })}
      {me && (
        <View accessibilityLabel="You" style={s.group}>
          <Text style={s.h2}>You</Text>
          <TouchableOpacity testID="settings-signout" accessibilityRole="button" style={s.row} onPress={() => onSignOut?.()}>
            <View style={s.label}>
              <Text style={s.plain}>Signed in as {me.first}</Text>
              {me.email ? <Text style={[s.sub, s.mono]}>{me.email}</Text> : null}
            </View>
            <Text style={s.signout}>Sign out ›</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Palette.cream },
  pad: { padding: Spacing.lg },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.borderMuted },
  label: { flex: 1 },
  title: { fontFamily: FontFamilies.sansBold, color: Palette.night.background, fontSize: 16 },
  plain: { fontFamily: FontFamilies.sansMedium, color: Palette.night.background, fontSize: 16 },
  sub: { fontFamily: FontFamilies.sansMedium, color: Palette.textMuted, fontSize: 13, marginTop: 2 },
  mono: { fontFamily: FontFamilies.mono },
  go: { color: Palette.textMuted, fontSize: 20, marginLeft: Spacing.md },
  group: { marginTop: Spacing.lg },
  h2: { fontFamily: FontFamilies.serif, color: Palette.night.background, fontSize: 18, marginBottom: Spacing.md },
  signout: { fontFamily: FontFamilies.sansBold, color: Palette.forestGreen, fontSize: 15 },
});

export default AdminSettings;
