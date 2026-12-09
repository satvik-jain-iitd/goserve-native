// Web's StaffLanding (app/src/ui/index.tsx at 62d2cf4): the kitchen, rider and admin pages before the work starts.
// The landing page with a slip head (the app's name, a word on the right), then the page's own parts, then the error line.
// Built on InkLanding, so the logo, kicker, slip, fonts, Day and Night are the customer's. Parity pass 1, 10 Dec 2026,
// from web's phone-true measurements of kitchen-not-staff and admin-not-admin (docs/parity/evidence/web/62d2cf4/states).
import React from "react";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";
import { InkLanding, inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

export interface StaffLandingProps {
  kicker: string;
  app: string;
  right: string;
  label?: string;
  error?: string | null;
  /** The page's title (web's .ui-slip-title). Pages built before pass 1 pass their own title as a child instead. */
  title?: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** The staff page's own parts, as plain numbers, so a test can hold them against web's measured values. */
export const staffLayout = ({ color }: InkTokens) =>
  ({
    // a <p role="status"> in the slip: 12 (the slip's gap) + 16 (its own margin) under the title; Anek Latin 400 at 16 / 23.2
    text: { marginTop: 28, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    // the buttons sit at the slip's foot, 12 apart (ui.css 1276)
    foot: { marginTop: "auto", paddingTop: 12, gap: 12 },
    // .ui-field-error in a landing slip: centred, 14, 600, the error colour, 12 under the last part
    error: { marginTop: 12, ...inkType("body", 600, 14, 20.3), textAlign: "center", color: color.error },
  }) as const;

export const StaffLanding: React.FC<StaffLandingProps> = ({ kicker, app, right, label, error, title, children, testID = "staff-landing" }) => {
  const { tokens } = useInk();
  const s = staffLayout(tokens);
  return (
    <InkLanding kicker={kicker} head={{ app, right }} title={title} label={label || app} testID={testID}>
      {children}
      {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
    </InkLanding>
  );
};

/** A line of words on a staff page (web: a <p role="status">). */
export const StaffText: React.FC<{ children: React.ReactNode; testID?: string }> = ({ children, testID }) => {
  const { tokens } = useInk();
  return <Text testID={testID} accessibilityLiveRegion="polite" style={staffLayout(tokens).text}>{children}</Text>;
};

/** The staff page's buttons, at the slip's foot. */
export const StaffFoot: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { tokens } = useInk();
  return <View style={staffLayout(tokens).foot as ViewStyle}>{children}</View>;
};
