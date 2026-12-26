import React from "react";
import { AppState, View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InkBlurRoot, InkMotionProvider, InkParityLinks, InkParityScreens, InkStatusBar, InkThemeProvider, PARITY_STILL, appStore } from "@goserve/ui-components";
import { apiClient, liveCodes, livePush } from "@goserve/api-client";
import { alertsState, askAlerts, deviceToken } from "@goserve/shared-utils";
import { configureAlertServer } from "@goserve/native-loud-alert";
import { beatPhone, keepPhone } from "@goserve/native-staff-alert";
import { SetUpPhone } from "./screens/SetUpPhone";
import { Palette } from "@goserve/design-system";
import { KitchenGate } from "./screens/KitchenGate";
import { KITCHEN_PARITY } from "./parity";
import { KitchenScreen, type KitchenScreenProps } from "./screens/KitchenScreen";
import type { KitchenGateState } from "./screens/KitchenGate";
import { buyListPartRows, cookPlanPartRows, forecastPartRows, countLastLines, countSheetFacts, saveCountLines, type CountSheetFacts } from "./brain/liveReads";
import { CountSheet } from "./brain/CountSheet";

// The code switch is OFF by default, as on web. A phone can switch it on for itself with ?codes=1 (web build only).
// Live builds read the switch from the server (below).
const codesOn = typeof window !== "undefined" && !!window.location?.search && new URLSearchParams(window.location.search).get("codes") === "1";

/** A live read for one part: undefined until it answers, and undefined when it fails (the part is not drawn). A new key reads again. */
function useLive<T>(read: () => Promise<T | undefined>, key: string): T | undefined {
  const [value, setValue] = React.useState<T>();
  React.useEffect(() => {
    let on = true;
    void read().then((v) => { if (on) setValue(v); });
    return () => { on = false; };
  }, [key]);
  return value;
}

/** The kitchen screen with the AI parts fed by their live reads (pilot step 2). A build that is not live reads nothing. */
const LiveKitchen: React.FC<KitchenScreenProps & { gate: KitchenGateState }> = (props) => {
  const k = props.gate.kitchenId;
  const now = () => new Date().toISOString();
  const forecast = useLive(() => forecastPartRows(apiClient.live, k, now()), `forecast:${k}`);   // W1 (1-S20)
  const buyList = useLive(() => buyListPartRows(apiClient.live, k, now()), `buy:${k}`);   // W2 (10-S18)
  const cookPlan = useLive(() => cookPlanPartRows(apiClient.live, k, now()), `plan:${k}`);   // W3 (5-S27)
  // W4 (6-S23, 6-S24): the count row, its sheet, and a fresh read of the row after a save
  const [counted, setCounted] = React.useState(0);
  const countLast = useLive(() => countLastLines(apiClient.live, k, now()), `count:${k}:${counted}`);
  const [counting, setCounting] = React.useState<CountSheetFacts | null>(null);
  const saveCount = async (lines: Parameters<typeof saveCountLines>[0]) => {
    const n = await saveCountLines(lines, counting?.carried ?? {});
    if (n !== null) setCounted((c) => c + 1);
    return n;
  };
  return (
    <>
      <KitchenScreen {...props} reasonRows={apiClient.live} forecast={forecast} buyList={buyList} cookPlan={cookPlan} countLast={countLast} onCount={() => void countSheetFacts(k, now()).then(setCounting)} />
      {counting ? (
        <CountSheet kitchenId={k} day={counting.day} dishes={counting.dishes} sold={counting.sold} carried={counting.carried} last={countLast ?? null}
          onSave={saveCount} onClose={() => setCounting(null)} />
      ) : null}
    </>
  );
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
  // Order alerts (web story 554): the phone's own permission; in live builds the device token goes to the server.
  const [alerts, setAlerts] = React.useState<"ask" | "blocked" | "on" | null>(null);
  React.useEffect(() => { void alertsState().then(setAlerts); }, []);
  const turnOn = async () => {
    const st = await askAlerts();
    setAlerts(st);
    if (st === "on" && apiClient.live) { const d = await deviceToken(); if (d) await livePush.registerDevice(d, "kitchen", (id, key) => keepPhone(String(id), key)); }
  };
  React.useEffect(() => {
    if (!apiClient.live) return;
    const read = () => void liveCodes.codeSwitch("pickup_code_on").then(setCodeOn);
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
        <InkParityScreens screens={KITCHEN_PARITY}>
          <KitchenGate>
            {(gate) => <><LiveKitchen gate={gate} alerts={alerts} onTurnOnAlerts={() => void turnOn()} pickupCodeOn={codeOn} onCheckCode={apiClient.live ? (o, code) => liveCodes.kitchenHandover(o.id, code) : undefined} />{apiClient.live ? <SetUpPhone store={appStore()} /> : null}</>}
          </KitchenGate>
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
    backgroundColor: Palette.night.background,
  },
});

