import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { StaffLanding } from "@goserve/ui-components";
import Svg, { Path } from "react-native-svg";

export type KitchenGateState = {
  kitchenId: string;
  name: string;
  open: boolean | null;
  opensAt: string | null;
  closesAt: string | null;
  lat: number | null;
  lng: number | null;
  email: string | null;
  flipOpen: () => Promise<void>;
  retry: () => void;
  signOut: () => void;
};

/** Web's four doors: still reading, no Google sign-in yet (K1), signed in but not on the staff list (K2), kitchen staff. */
export type KitchenGateStatus = "loading" | "signed_out" | "not_staff" | "staff";

export interface KitchenGateProps {
  children: (gate: KitchenGateState) => React.ReactNode;
  /** The door to start on. Default: staff (signed_out with ?signedIn=false on web). */
  initialStatus?: KitchenGateStatus;
  initialKitchenId?: string;
  initialName?: string;
  initialOpen?: boolean;
  testID?: string;
}

// 4-Color Google G Icon Component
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

/**
 * KitchenGate: the kitchen app's door and its open switch.
 * Source: web origin/main (ac13c7ab):app/src/screens/KitchenGate.tsx (boards K1, K2). States and words are web's.
 */
// ponytail: there is no real sign-in in native. The door is a mock: it starts on `initialStatus` (default staff), "Continue with Google"
// always lets you in, and nothing reads a staff list. The loading and not-staff doors are built and tested, but only a prop reaches them.
// Upgrade: a session + my-kitchen read in api-client that sets the status.
const getInitialStatus = (): KitchenGateStatus => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    if (new URLSearchParams(window.location.search).get("signedIn") === "false") return "signed_out";
  }
  return "staff";
};

export const KitchenGate: React.FC<KitchenGateProps> = ({
  children,
  initialStatus,
  initialKitchenId = "kit-patna-1",
  initialName = "Hub #1 — Boring Road, Patna",
  initialOpen = true,
  testID = "kitchen-gate",
}) => {
  const [status, setStatus] = useState<KitchenGateStatus>(() => initialStatus ?? getInitialStatus());
  const [isOpen, setIsOpen] = useState<boolean>(initialOpen);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const flipOpen = async () => {
    setError(null);
    setIsOpen((prev) => !prev);
  };

  const handleSignIn = () => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setStatus("staff");
    }, 400);
  };

  const handleSignOut = () => {
    setStatus("signed_out");
  };

  if (status === "loading") {
    return (
      <View style={styles.gateWrapper} testID={testID}>
        <View style={styles.head}>
          <Text style={styles.h1}>Your kitchen</Text>
          <Text style={styles.meta}>Loading…</Text>
        </View>
        <ActivityIndicator style={styles.loading} color={Palette.primary} />
      </View>
    );
  }

  // K2: signed in, but the account is not on the staff list
  if (status === "not_staff") {
    return (
      <StaffLanding kicker="Kitchen app · tickets in, food out" app="Kitchen" right="Signed in" label="Not kitchen staff" error={error} testID={testID}>
        <Text style={styles.title}>Not kitchen staff yet</Text>
        <Text style={styles.subtitle} accessibilityRole="summary">
          This account is not kitchen staff. Ask the admin to add it to your kitchen, then open this page again.
        </Text>
        {/* Owner rule over web: two different options stack full width with the main (filled) one last. Web has Check again first. */}
        <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={handleSignOut} activeOpacity={0.8} accessibilityRole="button">
          <Text style={[styles.btnText, styles.btnGhostText]}>Sign out</Text>
        </TouchableOpacity>
        {/* ponytail: Check again reads nothing (web reloads the page and reads the staff list again); the mock answer cannot change. */}
        <TouchableOpacity style={styles.btn} onPress={() => setStatus(initialStatus ?? "not_staff")} activeOpacity={0.8} accessibilityRole="button">
          <Text style={styles.btnText}>Check again</Text>
        </TouchableOpacity>
      </StaffLanding>
    );
  }

  // K1: no Google sign-in yet
  if (status === "signed_out") {
    return (
      <StaffLanding
        kicker="Kitchen app · tickets in, food out"
        app="Kitchen"
        right="Google"
        label="Sign in to cook"
        error={error}
        testID={testID}
      >
        <Text style={styles.title}>Sign in to cook</Text>
        <Text style={styles.subtitle}>
          Then: new orders ring on this phone.
        </Text>

        <TouchableOpacity
          style={[styles.googleButton, busy && styles.disabledButton]}
          onPress={handleSignIn}
          disabled={busy}
          activeOpacity={0.88}
          testID="kitchen-signin-button"
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
        >
          <GoogleIcon />
          {busy ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          )}
        </TouchableOpacity>
      </StaffLanding>
    );
  }

  // Kitchen staff
  const gateState: KitchenGateState = {
    kitchenId: initialKitchenId,
    name: initialName,
    open: isOpen,
    opensAt: "11:00 AM",
    closesAt: "11:00 PM",
    lat: 25.612,
    lng: 85.1215,
    email: "chef@goserve.in",
    flipOpen,
    retry: () => setError(null),
    signOut: handleSignOut,
  };

  return <View style={styles.gateWrapper} testID={testID}>{children(gateState)}</View>;
};

const styles = StyleSheet.create({
  gateWrapper: {
    flex: 1,
  },
  head: { paddingHorizontal: Spacing.base, paddingTop: Spacing.base, paddingBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.hairline, gap: 2, backgroundColor: Palette.cream },
  h1: { fontFamily: FontFamilies.display, fontSize: 22, color: Palette.ink },
  meta: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.textMuted },
  loading: { marginTop: Spacing.lg },
  btn: { width: "100%", minHeight: 48, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Palette.primary, backgroundColor: Palette.primary, alignItems: "center", justifyContent: "center", marginTop: Spacing.md },
  btnGhost: { backgroundColor: "transparent" },
  btnText: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.onPrimary },
  btnGhostText: { color: Palette.primary },
  title: {
    fontFamily: FontFamilies.display,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.ink,
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.textMuted,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  googleButton: {
    position: "relative",
    width: "100%",
    backgroundColor: "#4285F4",
    height: 50,
    borderRadius: Radius.sm, // Strict 6px square corners
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#4285F4",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4,
  },
  googleButtonText: {
    fontFamily: FontFamilies.display,
    fontSize: 15.5,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  googleIconContainer: {
    position: "absolute",
    left: 6,
    top: 6,
    width: 38,
    height: 38,
    backgroundColor: "#FFFFFF",
    borderRadius: Radius.xs, // 4px square radius
    justifyContent: "center",
    alignItems: "center",
  },
  disabledButton: {
    opacity: 0.6,
  },
});
