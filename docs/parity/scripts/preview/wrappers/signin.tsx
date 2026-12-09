// Preview wrappers for the four sign-in steps (web's set-ups at 62d2cf4, read from their anchors).
import React from "react";
import { SignInSteps } from "../../../../../apps/customer/src/screens/SignInSteps";

const noop = () => {};
export const NumberPreview: React.FC = () => <SignInSteps way="mobile" onWays={noop} onVerified={noop} />;
export const CodePreview: React.FC = () => <SignInSteps way="mobile" onWays={noop} onVerified={noop} start={{ step: "code", phone: "9876543210", wait: 30 }} />;
export const EmailPreview: React.FC = () => <SignInSteps way="email" onWays={noop} onVerified={noop} />;
export const PasswordPreview: React.FC = () => <SignInSteps way="email" onWays={noop} onVerified={noop} start={{ step: "password", email: "asha@example.com", has: "new" }} />;
