import React from "react";
import { AppState, View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InkBlurRoot, InkMotionProvider, InkParityLinks, InkParityScreens, InkStatusBar, InkThemeProvider, PARITY_STILL, appStore } from "@goserve/ui-components";
import { apiClient, liveBrain, liveCodes, liveStaff } from "@goserve/api-client";
import type { ConsentLine } from "@goserve/brain";
import { Palette } from "@goserve/design-system";
import { beatPhone, configureAlertServer } from "@goserve/native-staff-alert";
import { RiderGate } from "./screens/RiderGate";
import { RIDER_PARITY } from "./parity";
import { RiderScreen } from "./screens/RiderScreen";
import { RIDER_NOTICE, placeNoticeOf } from "./brain/PlaceNotice";

// The code switch is OFF by default, as on web. A phone can switch it on for itself with ?codes=1 (web build only).
// Live builds read the switch from the server (below).
const codesOn = typeof window !== "undefined" && !!window.location?.search && new URLSearchParams(window.location.search).get("codes") === "1";


/** The rider screen, with what web's rider screen reads besides the orders once the rider is signed in (live builds). */
const RiderReads: React.FC<{ gate: React.ComponentProps<typeof RiderScreen>["gate"]; dropCodeOn: boolean }> = ({ gate, dropCodeOn }) => {
  // Live builds: what web's rider screen reads besides the orders (the admin's past days, the ways to collect, the UPI QR,
  // the kitchen, the support number). The stand-in keeps the screen's own defaults.
  const [reads, setReads] = React.useState<{ pastDays: number | "fail" | null; methods?: ("cash" | "upi_door")[]; qrUrl?: string | null; kitchen?: { name?: string | null; lat?: number | null; lng?: number | null; phone?: string | null; closes?: string | null } | null; supportPhone?: string | null }>({ pastDays: null });
  const readPast = React.useCallback(() => { void liveStaff.readPastDays().then((d) => setReads((r) => ({ ...r, pastDays: d })), () => setReads((r) => ({ ...r, pastDays: "fail" }))); }, []);
  React.useEffect(() => {
    if (!apiClient.live) return;
    readPast();
    void Promise.all([liveStaff.readRiderQr(), apiClient.getDoorMethods(), liveStaff.fetchOnlyKitchen().catch(() => null), apiClient.supportPhone()]).then(([q, m, k, phone]) => {
      setReads((r) => ({ ...r, qrUrl: q.ok ? q.url : null, methods: q.ok ? m : [], kitchen: k ? { name: k.name, lat: k.lat, lng: k.lng, phone: k.phone, closes: k.closes_at?.slice(0, 5) ?? null } : undefined, supportPhone: phone }));
    });
  }, [readPast]);
  // W12 (F6-S15): the place notice before the first Go online. Live only; a failed read (null) leaves it out.
  const [consent, setConsent] = React.useState<ConsentLine[] | null>(null);
  React.useEffect(() => { if (apiClient.live) void liveBrain.readMyConsent().then(setConsent); }, []);
  const me = gate?.riderId;
  const onYes = () => {
    const v = RIDER_NOTICE.version;
    setConsent((l) => l && [...l, { userId: me ?? "", role: "rider", purpose: "P3", noticeVersion: v, given: true, at: new Date().toISOString() }]);
    void liveBrain.saveConsent("P3", true, v);   // a failed save asks again on the next start
  };
  return <RiderScreen gate={gate} dropCodeOn={dropCodeOn} {...(apiClient.live ? reads : {})} onRetryPastDays={readPast} placeNotice={me ? placeNoticeOf(apiClient.live, consent, me, onYes) : undefined} />;
};

/** Pass the app's public server address and anon key to background alerts; skip when either is empty. */
export function wireAlertServer(
  url: string = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
  anon: string = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
  configure: (u: string, k: string) => boolean = configureAlertServer
): boolean {
  if (!url || !anon) return false;
  return configure(url, anon);
}

/** Configure background alerts and send one device_beat_v1 at app start when server config is present. */
export function startAlerts(
  url: string = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
  anon: string = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
  configure: (u: string, k: string) => boolean = configureAlertServer,
  beat: () => boolean = beatPhone
): boolean {
  const wired = wireAlertServer(url, anon, configure);
  if (wired) beat();
  return wired;
}

export const App: React.FC = () => {
  // Live builds keep the sign-in in the app's saved values (the test server); picture builds draw the sample data.
  React.useState(() => apiClient.useStore(appStore()));
  // Let background alerts report notice_heard_v1 using the same public server env vars as packages/api-client/src/live.ts.
  React.useEffect(() => { startAlerts(); }, []);
  // Live builds read the admin's code switch (web useCodeSwitch: at start and when the app comes back to the front); any failed read is off.
  const [codeOn, setCodeOn] = React.useState(codesOn);
  React.useEffect(() => {
    if (!apiClient.live) return;
    const read = () => void liveCodes.codeSwitch("drop_code_on").then(setCodeOn);
    read();
    const sub = AppState.addEventListener("change", (st) => { if (st === "active") read(); });
    return () => sub.remove();
  }, []);
  return (
    <SafeAreaProvider>
      <InkBlurRoot>
      {/* Day and Night by web's rule, as the customer app; a parity build (the Android picture rig) can pin a theme and open
          a state with a link (src/parity.tsx). A shipped build ignores those links. */}
      <InkThemeProvider store={appStore()}>
        <InkParityLinks />
        <InkMotionProvider still={PARITY_STILL}>
      <View style={styles.container}>
        <InkStatusBar />
        <InkParityScreens screens={RIDER_PARITY}>
          <RiderGate>
            {(gate) => <RiderReads gate={gate} dropCodeOn={codeOn} />}
          </RiderGate>
        </InkParityScreens>
      </View>
        </InkMotionProvider>
      </InkThemeProvider>
      </InkBlurRoot>
    </SafeAreaProvider>
  );
};

export default App;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
});
