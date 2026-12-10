// Preview wrapper for state "account" (web's set-up at 62d2cf4, read from its anchors): no name or phone saved, the
// place Flat 4, Green Park, signed out, alerts blocked, Day picked, build dev.
import React from "react";
import { AccountScreen } from "../../../../../apps/customer/src/screens/AccountScreen";

const noop = () => {};
export const AccountPreview: React.FC<{ look?: "day" | "night" }> = () => (
  <AccountScreen name="" phone="" email={null} photo={null} address="Flat 4, Green Park" onName={noop} onPhone={noop} alerts="none" onAlerts={noop} live={null}
    onForget={noop} onDeleteAccount={async () => null} onMenu={noop} onAddresses={noop} onOrders={noop} onContinueWithGoogle={noop} onSignOut={noop}
    onFeedback={noop} onPrivacy={noop} onTerms={noop} />
);

// feedback-sheet: You → Help us improve (story 2004): the sheet over the You page, as App draws it at its root.
import { StyleSheet as RNStyle, View as RNView } from "react-native";
const RNW = require("react-native-web");
import FeedbackSheet from "../../../../../apps/customer/src/screens/FeedbackSheet";
const InPlace = ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible === false ? null : <RNView style={RNStyle.absoluteFill}>{children}</RNView>);
export const FeedbackSheetPreview: React.FC = () => {
  RNW.Modal = InPlace;
  return <RNView style={{ flex: 1 }}><AccountPreview /><FeedbackSheet open onClose={() => {}} screen="account" order={null} send={async () => undefined} /></RNView>;
};
