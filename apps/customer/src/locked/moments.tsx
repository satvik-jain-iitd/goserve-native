// The customer app's named moments, one per drawing name. In a parity build only, this link draws one in place of the app:
//   goserve-customer://parity?moment=<drawing name>&theme=day|night   (packages/ui-components/src/InkParity.tsx)
// QA's gate reads MOMENTS too. A moment draws its end state at the first draw, from props and sample data (./sample);
// it waits for no effect, timer or network.
// A later card keeps its moments in its own file (moments<Name>.tsx) and joins them inside bare({ ... }) at the end.
import React from "react";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { InkStatusBar } from "@goserve/ui-components";
import OfflineEmpty from "../screens/OfflineEmpty";

type Moments = Record<string, () => React.ReactElement>;

// v3-nonet (no internet): today's screen. It proves that the link works; the drawn look comes in wave 3.
const noNet = () => (
  <>
    <InkStatusBar />
    <OfflineEmpty onRetry={() => {}} />
  </>
);
const first: Moments = { "v3-nonet-d": noNet, "v3-nonet-n": noNet };

// A drawing has no phone bar, so every moment is drawn with all four safe-area insets at 0. The moment is a child of the
// provider, so its own hooks read 0. (The tests' stand-in for the insets library has no context: then it is drawn as is.)
const ZERO = { top: 0, right: 0, bottom: 0, left: 0 };
const bare = (moments: Moments): Moments => Object.fromEntries(Object.entries(moments).map(([name, draw]) => [name, () => (
  SafeAreaInsetsContext
    ? <SafeAreaInsetsContext.Provider value={ZERO}>{React.createElement(draw)}</SafeAreaInsetsContext.Provider>
    : React.createElement(draw)
)]));

export const MOMENTS: Moments = bare({ ...first });
