import React from "react";
import { View, Text, type ViewStyle } from "react-native";
import { InkGoogleButton, InkSmallButton, inkType, useInk } from "@goserve/ui-components";

// Port of origin/main:app/src/screens/SignIn.tsx (62d2cf4). One line: "Continue with Google", or "Signed in as <name>".
// The small one (You page) is web's .ui-btn ghost, 44 high; the big one (the landing pages) is InkGoogleButton.
// Auth lives with the caller: data in via props, taps out via callbacks. No network calls here.
export interface SignInProps {
  name?: string | null;          // signed-in display name; set = banner state
  error?: string | null;         // shown under the button (role alert)
  help?: string;
  big?: boolean;
  filled?: boolean;
  mark?: boolean;                // show the Google G chip (the big one)
  googleMark?: unknown;          // kept for callers; the G is drawn
  onContinueWithGoogle: () => void;
  onSignOut: () => void;
}

export default function SignIn({ name, error, help, big, mark, onContinueWithGoogle, onSignOut }: SignInProps) {
  const { tokens } = useInk();
  const words = { ...inkType("body", 400, 16, 23.2), color: tokens.color.mdOnSurface };
  const small = { ...inkType("body", 400, 13, 18.85), color: tokens.color.textMuted };
  if (name) {
    return (
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as ViewStyle}>
        <Text testID="signed-in" style={words}>Signed in as {name}</Text>
        <InkSmallButton ghost label="Sign out" onPress={onSignOut} testID="google-signout" />
      </View>
    );
  }
  return (
    <View style={big ? ({ width: "100%", gap: 16 } as ViewStyle) : ({ gap: 6 } as ViewStyle)}>
      {big
        ? <InkGoogleButton onPress={onContinueWithGoogle} mark={mark !== false} testID="google-signin" />
        : <InkSmallButton ghost label="Continue with Google" onPress={onContinueWithGoogle} testID="google-signin" />}
      {help ? <Text style={small}>{help}</Text> : null}
      {error ? <Text accessibilityRole="alert" style={{ ...inkType("body", 400, 16, 23.2), color: tokens.color.mdError }}>{error}</Text> : null}
    </View>
  );
}
