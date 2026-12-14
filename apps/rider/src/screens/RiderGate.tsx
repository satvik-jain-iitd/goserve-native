// The rider app's door and duty switch.
// Port of GoServe web origin/main (ac13c7ab):app/src/screens/RiderGate.tsx (boards R1, R2). States and words are web's.
import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Platform, AppState } from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { InkButton, StaffFoot, StaffLanding, StaffText, StaffWelcome, appStore, inkType, useInk, type InkTokens } from "@goserve/ui-components";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiClient, googleWebClientId, liveAuth, liveStaff, realtimeBus } from "@goserve/api-client";
import { askGoogle } from "@goserve/native-google";
import { shareDutyPlace } from "../lib/dutyPlace";
import { bubbleFeed, bubbleSwitch } from "../lib/bubble";
import Svg, { Path } from "react-native-svg";

export type RiderGateState = {
  riderId: string;
  name: string;
  phone: string | null;
  online: boolean;
  flipOnline: () => Promise<void>;
  signOut: () => void;
  /** A band (the location line or an error) sits above the screen and took the status bar's room. */
  topTaken?: boolean;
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
  // Live builds (the test server) read the door as web's gate does and send the place while online; picture builds keep the
  // stand-in, where a fixed place goes out on the app's own bus every 10 seconds.
  const live = apiClient.live;
  const [status, setStatus] = useState<RiderGateStatus>(() => (live ? "loading" : initialStatus ?? getInitialStatus()));
  const [online, setOnline] = useState<boolean>(initialOnline);
  const [error, setError] = useState<string | null>(initialError);
  const [tries, setTries] = useState(0);
  const [me, setMe] = useState<{ id: string; name: string; phone: string | null } | null>(null);
  const [hasPassword, setHasPassword] = useState(false);
  const [locOff, setLocOff] = useState(false);
  const isOnline = status === "rider" && online;

  useEffect(() => {
    if (!live) return;
    let alive = true;
    liveStaff.riderDoor().then((d) => {
      if (!alive) return;
      if (d.status === "rider") { setMe({ id: d.userId, name: d.row.name ?? "", phone: d.row.phone ?? null }); setOnline(d.row.online); apiClient.useStaffScope({ column: "rider_id", value: d.userId }); }
      else { setMe(null); apiClient.useStaffScope(null); }
      setHasPassword(d.status === "not_rider" && d.hasPassword);
      setStatus(d.status);
    }, () => { if (alive) { setError(LOAD_ERROR); setStatus("signed_out"); } });
    return () => { alive = false; };
  }, [live, tries]);

  // Web RiderGate (story A5, 1497, 1686): while online, the place is sent at once the first time and then every 10 s (the last
  // place again when the phone gives no new one); a refusal shows the location line. On Android the phone's own service does it
  // (DEC-20), so it goes on with the screen off. Story 1497: after a refusal, coming back to the front (from the phone's
  // settings) tries again, so an allowed location is picked up with no restart.
  const [front, setFront] = useState(0);
  useEffect(() => {
    if (!live || !locOff) return;
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") setFront((n) => n + 1); });
    return () => sub.remove();
  }, [live, locOff]);
  useEffect(() => {
    if (!live || !isOnline) { setLocOff(false); return; }
    return shareDutyPlace({ spot: () => setLocOff(false), off: (denied) => { if (denied) setLocOff(true); } });
  }, [live, isOnline, front]);

  // The rider bubble (DEC-29) shows only while online, and warns while the location line shows; the screen sends the job.
  useEffect(() => { bubbleFeed.switchOn(bubbleSwitch(appStore())); }, []);
  useEffect(() => {
    bubbleFeed.set({ online: isOnline, locOff });
    return () => bubbleFeed.set({ online: false });
  }, [isOnline, locOff]);

  useEffect(() => {
    if (live || !isOnline) return;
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

  const signOut = () => {
    if (!live) { setStatus("signed_out"); return; }
    void liveStaff.staffSignOut().catch(() => {}).finally(() => { apiClient.useStaffScope(null); setStatus("loading"); setTries((n) => n + 1); });
  };
  const [busy, setBusy] = useState(false);
  const signIn = async () => {
    setError(null);
    if (!live) { setStatus("rider"); return; }
    setBusy(true);
    const r = await liveAuth.googleSignIn("signin", () => askGoogle(googleWebClientId()));
    setBusy(false);
    if (r.ok) { setStatus("loading"); setTries((n) => n + 1); } else if (r.message) setError(r.message);
  };
  // The E2E rider's email sign-in (the customer app's own call); only the test-only form below calls it.
  const emailIn = async (email: string, password: string) => {
    setError(null);
    setBusy(true);
    const r = await liveAuth.emailSignIn(email, password);
    setBusy(false);
    if (r.ok) { setStatus("loading"); setTries((n) => n + 1); } else setError(r.message);
  };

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
      // Not a rider (parity pass 1): the kitchen's measured page with the rider's words; the button order is the owner's rule.
      <StaffLanding kicker="Rider app · one delivery at a time" app="Rider" right="Signed in" label="Not a rider" title="Not a rider yet" error={error} testID={testID}>
        <StaffText>{hasPassword ? liveStaff.HAS_PASSWORD : "This Google account is not on the rider list. Ask the admin to add it, then open this page again."}</StaffText>
        {/* Owner rule over web: two different options stack full width with the main (filled) one last. Web has Check again first. */}
        <StaffFoot>
          <InkButton testID="rider-sign-out" variant="ghost" label="Sign out" onPress={signOut} />
          {/* Web reloads the page and reads the rider list again; live builds read it again, the stand-in keeps its answer. */}
          <InkButton testID="rider-check-again" label="Check again" onPress={() => { if (live) { setStatus("loading"); setTries((n) => n + 1); } else setStatus(initialStatus ?? "not_rider"); }} />
        </StaffFoot>
      </StaffLanding>
    );
  }

  // R1: no Google sign-in yet
  if (status === "signed_out") {
    const welcome = (
      // State rider-signin (parity pass 1): web's GoogleWelcome with the scooter on the lime disc.
      <StaffWelcome app="rider" onSignIn={() => void signIn()} busy={busy} error={error} testID={testID} />
    );
    // test only; remove before production launch (owner, 14 Dec)
    if (process.env.EXPO_PUBLIC_E2E_SIGNIN !== "1") return welcome;
    return <View style={styles.container}>{welcome}<E2eSignIn busy={busy} onSignIn={(e, p) => void emailIn(e, p)} /></View>;
  }

  // web's .ui-note.error over the screen (RiderGate.tsx 82): 8 and the gutter inside, 14 / 600 in the error colour, on the page
  const bands = [error ? { text: error, role: "alert" as const } : null, (noLocation || locOff) && online ? { text: NO_LOCATION, role: "summary" as const } : null].filter(Boolean) as { text: string; role: "alert" | "summary" }[];
  const who = live && me ? { riderId: me.id, name: me.name, phone: me.phone } : { riderId: initialRiderId, name: initialName, phone: "+91 98110 99887" };
  return (
    <RiderBands bands={bands} testID={testID}>
      {children({ ...who, online, flipOnline, signOut, topTaken: bands.length > 0 })}
    </RiderBands>
  );
};

/** test only; remove before production launch (owner, 14 Dec). The CI picture run (android-shots.yml, live, rider) signs the
 *  E2E rider in here; a build without EXPO_PUBLIC_E2E_SIGNIN=1 never draws it, and phone builds refuse the flag. */
const E2eSignIn: React.FC<{ busy: boolean; onSignIn: (email: string, password: string) => void }> = ({ busy, onSignIn }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <View style={styles.e2e}>
      <TextInput testID="rider-e2e-email" accessibilityLabel="Test email" style={styles.e2eInput} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Test email" />
      <TextInput testID="rider-e2e-password" accessibilityLabel="Test password" style={styles.e2eInput} value={password} onChangeText={setPassword} autoCapitalize="none" secureTextEntry placeholder="Test password" />
      <InkButton testID="rider-e2e-continue" label="Continue" onPress={() => onSignIn(email.trim(), password)} disabled={busy || !email || !password} />
    </View>
  );
};

const styles = StyleSheet.create({
  e2e: { gap: Spacing.sm, paddingHorizontal: Spacing.base, paddingBottom: Spacing.base },
  e2eInput: { minHeight: 44, borderWidth: 1, borderColor: Palette.borderMuted, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, fontFamily: FontFamilies.body, fontSize: 16, color: Palette.ink, backgroundColor: Palette.white },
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

/** The lines over the rider screen. The first takes the status bar's room above it; the screen's head then sits 12 under them. */
export const RiderBands: React.FC<{ bands: { text: string; role: "alert" | "summary" }[]; children: React.ReactNode; testID?: string }> = ({ bands, children, testID }) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const note = bandLayout(tokens);
  return (
    <View style={[note.page, { backgroundColor: tokens.color.mdBackground }]} testID={testID}>
      {bands.map((b, i) => <Text key={i} style={[note.band, i === 0 && { paddingTop: insets.top + 8 }]} accessibilityRole={b.role}>{b.text}</Text>)}
      {children}
    </View>
  );
};
export const bandLayout = ({ color, size }: InkTokens) =>
  ({
    page: { flex: 1 },
    band: { paddingVertical: 8, paddingHorizontal: size.gutter, ...inkType("body", 600, 14, 20.3), color: color.mdError },
  }) as const;

