// The rider app's door and duty switch.
// Port of GoServe web origin/main (ac13c7ab):app/src/screens/RiderGate.tsx (boards R1, R2). States and words are web's.
import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Platform } from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { StaffLanding } from "@goserve/ui-components";
import { apiClient, realtimeBus } from "@goserve/api-client";
import Svg, { Path } from "react-native-svg";

export type RiderGateState = {
  riderId: string;
  name: string;
  phone: string | null;
  online: boolean;
  flipOnline: () => Promise<void>;
  signOut: () => void;
};

/** Web's four doors: still reading, no Google sign-in yet (R1), signed in but not on the rider list (R2), a rider. */
export type RiderGateStatus = "loading" | "signed_out" | "not_rider" | "rider";

export interface RiderGateProps {
  children: (gate: RiderGateState) => React.ReactNode;
  /** The door to start on. Default: rider (signed_out with ?signedIn=false on web). */
  initialStatus?: RiderGateStatus;
  initialRiderId?: string;
  initialName?: string;
  initialOnline?: boolean;
  /** The phone refused the location. The line shows only while online, as on web. */
  noLocation?: boolean;
  /** A line to start with, for example web's LOAD_ERROR. */
  initialError?: string | null;
  testID?: string;
}

export const LOAD_ERROR = "Could not load your rider details. Check your connection.";
export const DUTY_ERROR = "Could not change your status. Try again.";
export const NO_LOCATION = "Location band hai. Phone ki settings me is app ko location allow karein, tabhi customer ko aap dikhenge.";

/** Web's flip: the status changes only after the call succeeds. No flip first and undo later. */
export async function flipDuty(online: boolean, setDuty: (next: boolean) => Promise<unknown>): Promise<{ online: boolean; error: string | null }> {
  try {
    await setDuty(!online);
    return { online: !online, error: null };
  } catch {
    return { online, error: DUTY_ERROR };
  }
}

// The Google mark: its four colours are Google's own, not ours, so they are not design tokens.
const GoogleIcon: React.FC = () => (
  <View style={styles.googleIconContainer}>
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  </View>
);

// ponytail: there is no real sign-in and no expo-location in native. The door is a mock: it starts on `initialStatus` (default rider),
// "Continue with Google" always lets you in, nothing reads a rider list, and `noLocation` is only a prop. The loading, not-a-rider,
// load-error and location-off states are built and tested, but only props reach them.
// Upgrade: a session + my-rider read in api-client that sets the status, and expo-location that sets noLocation on a refusal.
const getInitialStatus = (): RiderGateStatus => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    if (new URLSearchParams(window.location.search).get("signedIn") === "false") return "signed_out";
  }
  return "rider";
};

export const RiderGate: React.FC<RiderGateProps> = ({
  children,
  initialStatus,
  initialRiderId = "rider-seed-1",
  initialName = "Raju Kumar",
  initialOnline = true,
  noLocation = false,
  initialError = null,
  testID = "rider-gate",
}) => {
  const [status, setStatus] = useState<RiderGateStatus>(() => initialStatus ?? getInitialStatus());
  const [online, setOnline] = useState<boolean>(initialOnline);
  const [error, setError] = useState<string | null>(initialError);
  const isOnline = status === "rider" && online;

  // ponytail: while online a made-up, fixed place goes out every 10 seconds (web's gap) and nobody listens to it yet.
  // Upgrade: expo-location watch + a sendLocation call in api-client; then also send at once on the first fix, as web does.
  useEffect(() => {
    if (!isOnline) return;
    const interval = setInterval(() => {
      realtimeBus.publish("rider:location_stream", { riderId: initialRiderId, name: initialName, lat: 25.612, lng: 85.123, updatedAt: new Date().toISOString() });
    }, 10_000);
    return () => clearInterval(interval);
  }, [isOnline, initialRiderId, initialName]);

  const flipOnline = async () => {
    setError(null);
    const r = await flipDuty(online, (next) => apiClient.setRiderDuty(next ? "online" : "offline"));
    setError(r.error);
    if (r.online === online) return;
    setOnline(r.online);
    realtimeBus.publish("rider:duty_changed", { riderId: initialRiderId, online: r.online });
  };

  const signOut = () => setStatus("signed_out");

  if (status === "loading") {
    return (
      <View style={styles.container} testID={testID}>
        <View style={styles.head}><Text style={styles.h1} accessibilityRole="header">Deliveries</Text></View>
        <ActivityIndicator style={styles.loading} color={Palette.primary} accessibilityLabel="Loading" />
      </View>
    );
  }

  // R2: signed in, but the account is not on the rider list
  if (status === "not_rider") {
    return (
      <StaffLanding kicker="Rider app · one delivery at a time" app="Rider" right="Signed in" label="Not a rider" error={error} testID={testID}>
        <Text style={styles.title}>Not a rider yet</Text>
        <Text style={styles.sub} accessibilityRole="summary">
          This Google account is not on the rider list. Ask the admin to add it, then open this page again.
        </Text>
        {/* Owner rule over web: two different options stack full width with the main (filled) one last. Web has Check again first. */}
        <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={signOut} activeOpacity={0.8} accessibilityRole="button">
          <Text style={[styles.btnText, styles.btnGhostText]}>Sign out</Text>
        </TouchableOpacity>
        {/* ponytail: Check again reads nothing (web reloads the page and reads the rider list again); the mock answer cannot change. */}
        <TouchableOpacity style={styles.btn} onPress={() => setStatus(initialStatus ?? "not_rider")} activeOpacity={0.8} accessibilityRole="button">
          <Text style={styles.btnText}>Check again</Text>
        </TouchableOpacity>
      </StaffLanding>
    );
  }

  // R1: no Google sign-in yet
  if (status === "signed_out") {
    return (
      <StaffLanding kicker="Rider app · one delivery at a time" app="Rider" right="Google" label="Sign in to ride" error={error} testID={testID}>
        <Text style={styles.title}>Sign in to ride</Text>
        <Text style={styles.sub}>Then: your next delivery shows here.</Text>
        <TouchableOpacity style={styles.googleBtn} onPress={() => { setError(null); setStatus("rider"); }} accessibilityRole="button" accessibilityLabel="Continue with Google">
          <GoogleIcon />
          <Text style={styles.googleBtnText}>Continue with Google</Text>
        </TouchableOpacity>
      </StaffLanding>
    );
  }

  return (
    <View style={styles.container} testID={testID}>
      {error ? <Text style={styles.note} accessibilityRole="alert">{error}</Text> : null}
      {noLocation && online ? <Text style={styles.note} accessibilityRole="summary">{NO_LOCATION}</Text> : null}
      {children({ riderId: initialRiderId, name: initialName, phone: "+91 98110 99887", online, flipOnline, signOut })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Palette.cream },
  head: { paddingHorizontal: Spacing.base, paddingTop: Spacing.base, paddingBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.hairline },
  h1: { fontFamily: FontFamilies.display, fontSize: 22, color: Palette.ink },
  loading: { marginTop: Spacing.lg },
  title: { fontFamily: FontFamilies.display, fontSize: 22, color: Palette.ink, textAlign: "center", marginBottom: Spacing.xs },
  sub: { fontFamily: FontFamilies.body, fontSize: 14, lineHeight: 20, color: Palette.textMuted, textAlign: "center", marginBottom: Spacing.lg },
  btn: { width: "100%", minHeight: 48, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Palette.primary, backgroundColor: Palette.primary, alignItems: "center", justifyContent: "center", marginTop: Spacing.md },
  btnGhost: { backgroundColor: "transparent" },
  btnText: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.onPrimary },
  btnGhostText: { color: Palette.primary },
  googleBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", minHeight: 48, backgroundColor: Palette.white, borderWidth: 1, borderColor: Palette.borderMuted, borderRadius: Radius.sm, paddingHorizontal: Spacing.lg },
  googleIconContainer: { marginRight: Spacing.md },
  googleBtnText: { fontFamily: FontFamilies.sansMedium, fontSize: 16, color: Palette.ink },
  note: { fontFamily: FontFamilies.bodyMedium, fontSize: 14, lineHeight: 20, color: Palette.statusFailed, backgroundColor: Palette.statusFailedBg, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.base },
});
