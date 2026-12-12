import React from "react";
import { AppState, View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InkBlurRoot, InkMotionProvider, InkParityLinks, InkParityScreens, InkStatusBar, InkThemeProvider, PARITY_STILL, appStore } from "@goserve/ui-components";
import { apiClient, liveCodes, livePush } from "@goserve/api-client";
import { alertsState, askAlerts, deviceToken } from "@goserve/shared-utils";
import { Palette } from "@goserve/design-system";
import { KitchenGate } from "./screens/KitchenGate";
import { KITCHEN_PARITY } from "./parity";
import { KitchenScreen, type KitchenScreenProps } from "./screens/KitchenScreen";
import type { KitchenGateState } from "./screens/KitchenGate";
import { buyListPartRows, cookPlanPartRows } from "./brain/liveReads";

// The code switch is OFF by default, as on web. A phone can switch it on for itself with ?codes=1 (web build only).
// Live builds read the switch from the server (below).
const codesOn = typeof window !== "undefined" && !!window.location?.search && new URLSearchParams(window.location.search).get("codes") === "1";

/** A live read for one part: undefined until it answers, and undefined for good when it fails (the part is not drawn). */
function useLive<T>(read: () => Promise<T | undefined>, key: string): T | undefined {
  const [value, setValue] = React.useState<T>();
  React.useEffect(() => {
    let on = true;
    setValue(undefined);
    void read().then((v) => { if (on) setValue(v); });
    return () => { on = false; };
  }, [key]);   // the key names the read; a new kitchen reads again
  return value;
}

/** The kitchen screen with the AI parts fed by their live reads (pilot step 2). A build that is not live reads nothing. */
const LiveKitchen: React.FC<KitchenScreenProps & { gate: KitchenGateState }> = (props) => {
  const k = props.gate.kitchenId;
  const now = () => new Date().toISOString();
  const buyList = useLive(() => buyListPartRows(apiClient.live, k, now()), `buy:${k}`);   // W2 (10-S18)
  const cookPlan = useLive(() => cookPlanPartRows(apiClient.live, k, now()), `plan:${k}`);   // W3 (5-S27)
  return <KitchenScreen {...props} buyList={buyList} cookPlan={cookPlan} />;
};

export const App: React.FC = () => {
  // Live builds keep the sign-in in the app's saved values (the test server); picture builds draw the sample data.
  React.useState(() => apiClient.useStore(appStore()));
  // Live builds read the admin's code switch (web useCodeSwitch: at start and when the app comes back to the front); any failed read is off.
  const [codeOn, setCodeOn] = React.useState(codesOn);
  // Order alerts (web story 554): the phone's own permission; in live builds the device token goes to the server.
  const [alerts, setAlerts] = React.useState<"ask" | "blocked" | "on" | null>(null);
  React.useEffect(() => { void alertsState().then(setAlerts); }, []);
  const turnOn = async () => {
    const st = await askAlerts();
    setAlerts(st);
    if (st === "on" && apiClient.live) { const d = await deviceToken(); if (d) await livePush.registerDevice(d); }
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
            {(gate) => <LiveKitchen gate={gate} alerts={alerts} onTurnOnAlerts={() => void turnOn()} pickupCodeOn={codeOn} onCheckCode={apiClient.live ? (o, code) => liveCodes.kitchenHandover(o.id, code) : undefined} />}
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

