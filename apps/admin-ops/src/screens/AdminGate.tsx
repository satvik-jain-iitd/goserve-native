import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { InkButton, InkGoogleButton, StaffE2ESignIn, StaffFoot, StaffLanding, StaffText } from "@goserve/ui-components";
import Svg, { Path } from "react-native-svg";
import { apiClient, googleWebClientId, liveAuth, liveStaff } from "@goserve/api-client";
import { askGoogle } from "@goserve/native-google";
import { loadSettings } from "../lib/settings";

export type AdminGateState = {
  adminId: string;
  name: string;
  email: string;
  signOut: () => void;
};

export type AdminStatus = "loading" | "signed_out" | "not_admin" | "admin";
export interface AdminGateProps {
  children: (gate: AdminGateState) => React.ReactNode;
  initialAdminId?: string;
  initialName?: string;
  initialEmail?: string;
  /** The door to start on (a test or a preview). Live builds read it as web does (is_admin, after claiming an invite). */
  initialStatus?: AdminStatus;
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
 * AdminGate: 1:1 Canonical Admin Staff Door
 * Source: origin/main:app/src/screens/AdminGate.tsx (Boards A1, A2)
 * Ensures only verified city founders & managers access operations control.
 */
const getInitialAdminAuthorized = (): boolean => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    if (params.get("signedIn") === "false") return false;
    if (params.get("signedIn") === "true") return true;
  }
  return true;
};

export const AdminGate: React.FC<AdminGateProps> = ({
  children,
  initialAdminId = "admin-seed-1",
  initialName = "Satvik Jain",
  initialEmail = "satvik@goserve.in",
  initialStatus,
  testID = "admin-gate",
}) => {
  const live = apiClient.live;
  const [status, setStatus] = useState<AdminStatus>(live ? "loading" : initialStatus ?? (getInitialAdminAuthorized() ? "admin" : "signed_out"));
  const authorized = status === "admin";
  const setAuthorized = (ok: boolean) => setStatus(ok ? "admin" : "signed_out");
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [me, setMe] = useState<{ id: string; first: string; email: string | null } | null>(null);
  const [hasPassword, setHasPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  // Web AdminScreen load: who is signed in, an invite claimed, then the admin check; the settings are read before the screen shows.
  useEffect(() => {
    if (!live) return;
    let alive = true;
    liveStaff.adminDoor().then(async (d) => {
      if (!alive) return;
      if (d.status === "admin") { setMe({ id: d.userId, first: d.first, email: d.email }); if (!(await loadSettings())) setError("Could not load. Check your connection and try again."); }
      setHasPassword(d.status === "not_admin" && d.hasPassword);
      if (alive) setStatus(d.status);
    }, () => { if (alive) { setError("Could not load. Check your connection and try again."); setStatus("signed_out"); } });
    return () => { alive = false; };
  }, [live, tries]);

  const signIn = async () => {
    if (!live) { setAuthorized(true); return; }
    setBusy(true); setError(null);
    const r = await liveAuth.googleSignIn("signin", () => askGoogle(googleWebClientId()));
    setBusy(false);
    if (r.ok) { setStatus("loading"); setTries((n) => n + 1); } else if (r.message) setError(r.message);
  };
  // The E2E admin account's email sign-in (the customer app's own call); only the test-only form below calls it.
  const emailIn = async (email: string, password: string) => {
    setBusy(true); setError(null);
    const r = await liveAuth.emailSignIn(email, password);
    setBusy(false);
    if (r.ok) { setStatus("loading"); setTries((n) => n + 1); } else setError(r.message);
  };
  const signOut = () => {
    if (!live) { setAuthorized(false); return; }
    void liveStaff.staffSignOut().catch(() => {}).finally(() => { setStatus("loading"); setTries((n) => n + 1); });
  };

  // Web AdminScreen (ac13c7ab): the header and "Loading…" while the admin check runs.
  if (status === "loading") {
    return (
      <View style={[styles.container, styles.loading]} testID={testID}>
        <Text style={styles.loadingTitle} accessibilityRole="header">Orders</Text>
        <Text style={styles.loadingMeta}>Loading…</Text>
      </View>
    );
  }
  // A2: signed in with Google, but not on the admin list.
  if (status === "not_admin") {
    return (
      <View style={styles.container} testID={testID}>
        {/* State admin-not-admin (parity pass 1): web's numbers through StaffLanding */}
        <StaffLanding kicker="Admin · the city in one hand" app="Admin" right="Signed in" label="Not an admin" title="Not an admin account" error={error}>
          <StaffText>{hasPassword ? liveStaff.HAS_PASSWORD : "This Google account is not on the admin list. Sign in with the admin account, or ask an admin to add this one."}</StaffText>
          <StaffFoot>
            <InkButton testID="admin-sign-out" label="Sign out" onPress={signOut} />
          </StaffFoot>
        </StaffLanding>
      </View>
    );
  }
  if (!authorized) {
    return (
      <View style={styles.container} testID={testID}>
        {/* State admin-signin (parity pass 1): the staff landing with the Google button at the slip's foot */}
        <StaffLanding kicker="Admin · the city in one hand" app="Admin" right="Google" label="Sign in" title="Sign in to run the city" error={error}>
          <StaffFoot>
            <InkGoogleButton testID="admin-signin-button" mark={false} busy={busy} onPress={() => void signIn()} />
          </StaffFoot>
        </StaffLanding>
        {/* test only; remove before production launch (owner, 14 Dec) */}
        {process.env.EXPO_PUBLIC_E2E_SIGNIN === "1" ? <StaffE2ESignIn app="admin" busy={busy} onSignIn={(e, p) => void emailIn(e, p)} /> : null}
      </View>
    );
  }

  return (
    <View style={styles.container} testID={testID}>
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {children(live && me ? { adminId: me.id, name: me.first, email: me.email ?? "", signOut } : {
        adminId: initialAdminId,
        name: initialName,
        email: initialEmail,
        signOut,
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  loading: { backgroundColor: Palette.cream, padding: Spacing.lg, paddingTop: Spacing.xxl },
  loadingTitle: { fontFamily: FontFamilies.serif, fontSize: 22, fontWeight: "700", color: Palette.ink },
  loadingMeta: { fontFamily: FontFamilies.mono, fontSize: 13, color: Palette.textMuted, marginTop: Spacing.sm },
  body: { fontSize: 15, lineHeight: 22, color: Palette.ink, marginBottom: Spacing.lg },
  signOutBtn: { minHeight: 48, borderRadius: Radius.sm, backgroundColor: Palette.forestGreen, alignItems: "center", justifyContent: "center" },
  signOutText: { fontSize: 15, fontWeight: "700", color: Palette.white },
  container: {
    flex: 1,
    backgroundColor: Palette.night.background,
  },
  card: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm, // Strict 6px square corners
    padding: Spacing.xl,
    marginTop: Spacing.lg,
  },
  title: {
    fontFamily: FontFamilies.serif,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.forestGreen,
    marginBottom: Spacing.lg,
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.borderMuted,
    borderRadius: Radius.sm, // Strict 6px square corners
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
  },
  googleIconContainer: {
    marginRight: 12,
  },
  googleBtnText: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 16,
    color: Palette.forestGreen,
  },
  errorBanner: {
    backgroundColor: "#FDE8E8",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "#F98080",
  },
  errorText: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    color: "#9B1C1C",
    textAlign: "center",
  },
});
