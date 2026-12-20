// Port of web AdminSettings (story 1832, 62d2cf4): a short list; each row says its state and opens its own screen.
// Parity pass 1 (state admin-settings): web's rows (bold title, a 14 state line, 8 above and below, a line under), the You group.
// Ops and Health are web pages reached by their address; a phone app has no address bar, so they sit in their own group
// under You (FND-0154).
import React from "react";
import { Pressable, ScrollView, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { ScrollCue, shownEmail, shownName, useInk } from "@goserve/ui-components";
import { adminLayout } from "./adminLayout";

export type SettingsView = "pay" | "offers" | "fees" | "rider" | "login" | "handover" | "support" | "rules" | "sim" | "ops" | "health";
const ROWS: { key: SettingsView | "feedback"; title: string }[] = [
  { key: "pay", title: "Payment methods" }, { key: "offers", title: "Offers" }, { key: "fees", title: "Fees and discounts" }, { key: "rider", title: "Rider app" },
  { key: "login", title: "Login" }, { key: "handover", title: "Hand-over codes" }, { key: "support", title: "Support" }, { key: "rules", title: "Rider rules" },
  { key: "sim", title: "Simulator" }, { key: "feedback", title: "Send feedback" },
];
const PAGES: { key: SettingsView; title: string }[] = [{ key: "ops", title: "Ops" }, { key: "health", title: "Health" }];
export const settingsTitle = (v: SettingsView) => [...ROWS, ...PAGES].find((r) => r.key === v)!.title;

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
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const go = <Text style={a.go as TextStyle} accessibilityElementsHidden importantForAccessibility="no">›</Text>;
  const row = (key: SettingsView | "feedback", title: string, sub?: string) => (
    <Pressable key={key} testID={`settings-row-${key}`} accessibilityRole="button" style={[a.row as ViewStyle, a.rowButton as ViewStyle]}
      onPress={() => (key === "feedback" ? onFeedback?.() : onOpen(key))}>
      <View style={a.label as ViewStyle}>
        <Text style={a.rowBold as TextStyle}>{title}</Text>
        {sub ? <Text style={a.rowSub as TextStyle}>{sub}</Text> : null}
      </View>
      {go}
    </Pressable>
  );
  return (
    <ScrollCue testID="settings-cue" meets={tokens.color.mdSurface}>{(cue) => (
    <ScrollView {...cue} testID={testID} style={a.grow as ViewStyle} contentContainerStyle={a.pad as ViewStyle}>
      {ROWS.map((r) => row(r.key, r.title, r.key === "feedback" ? undefined : lines[r.key]))}
      {me && (
        <View accessibilityLabel="You" style={a.group as ViewStyle}>
          <Text style={a.h2 as TextStyle} accessibilityRole="header">You</Text>
          <Pressable testID="settings-signout" accessibilityRole="button" style={[a.row as ViewStyle, a.rowButton as ViewStyle]} onPress={() => onSignOut?.()}>
            <View style={a.label as ViewStyle}>
              <Text style={a.rowLabel as TextStyle}>Signed in as {shownName(me.first)}</Text>
              {me.email ? <Text style={a.rowSubMono as TextStyle}>{shownEmail(me.email)}</Text> : null}
            </View>
            <Text style={a.signout as TextStyle}>Sign out ›</Text>
          </Pressable>
        </View>
      )}
      <View accessibilityLabel="Other pages" style={a.group as ViewStyle}>
        <Text style={a.h2 as TextStyle} accessibilityRole="header">Other pages</Text>
        {PAGES.map((r) => row(r.key, r.title))}
      </View>
    </ScrollView>
    )}</ScrollCue>
  );
}

export default AdminSettings;
