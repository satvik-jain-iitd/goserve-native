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
