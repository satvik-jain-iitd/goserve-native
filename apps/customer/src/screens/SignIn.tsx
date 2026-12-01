import React from "react";
import { View, Text, Pressable, Image, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";

// Port of origin/main:app/src/screens/SignIn.tsx. One line: "Continue with Google", or "Signed in as <name>".
// Auth lives with the caller: data in via props, taps out via callbacks. No network calls here.
export interface SignInProps {
  name?: string | null;          // signed-in display name; set = banner state
  error?: string | null;         // shown under the button (role alert)
  help?: string;
  big?: boolean;
  filled?: boolean;
  mark?: boolean;                // show the Google G chip
  googleMark?: any;              // image source for the G (web: /brand/google-g.svg)
  onContinueWithGoogle: () => void;
  onSignOut: () => void;
}

export default function SignIn({ name, error, help, big, filled, mark, googleMark, onContinueWithGoogle, onSignOut }: SignInProps) {
  const P: any = Palette, S: any = Spacing, T: any = Typography;
  const radius = (Radius as any)?.sm ?? 6;
  if (name) {
    return (
      <View style={[styles.notice, { padding: S?.md ?? 12 }]}>
        <Text testID="signed-in" style={{ color: P?.text ?? "#1a1a1a", fontSize: T?.body?.fontSize ?? 15 }}>Signed in as {name}</Text>
        <Pressable onPress={onSignOut} style={[styles.ghost, { borderRadius: radius }]} accessibilityRole="button">
          <Text style={{ color: P?.primary ?? "#1a1a1a", fontWeight: "600" }}>Sign out</Text>
        </Pressable>
      </View>
    );
  }
  const bg = filled ? (P?.primary ?? "#1a1a1a") : "transparent";
  const fg = filled ? (P?.onPrimary ?? "#ffffff") : (P?.primary ?? "#1a1a1a");
  return (
    <View style={big ? styles.stack : undefined}>
      <Pressable
        testID="google-signin"
        accessibilityRole="button"
        onPress={onContinueWithGoogle}
        style={[styles.btn, { backgroundColor: bg, borderColor: P?.primary ?? "#1a1a1a", borderRadius: radius, minHeight: big ? 52 : 44 }]}
      >
        {mark && (
          <View style={styles.gChip}>
            {googleMark ? <Image source={googleMark} style={{ width: 20, height: 20 }} /> : <Text style={{ fontWeight: "700" }}>G</Text>}
          </View>
        )}
        <Text style={{ color: fg, fontWeight: "600", fontSize: big ? 17 : 15 }}>Continue with Google</Text>
      </Pressable>
      {help ? <Text style={[styles.help, { color: P?.textMuted ?? "#555" }]}>{help}</Text> : null}
      {error ? <Text accessibilityRole="alert" style={{ color: P?.danger ?? "#b00020", marginTop: 8 }}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  ghost: { paddingHorizontal: 12, paddingVertical: 8 },
  stack: { width: "100%" },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 16, borderWidth: 1 },
  gChip: { width: 28, height: 28, borderRadius: 6, backgroundColor: "#ffffff", alignItems: "center", justifyContent: "center" },
  help: { marginTop: 8, fontSize: 13 },
});
