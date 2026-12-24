// The customer's first screen, state "welcome". Web: app/src/screens/OtpSheet.tsx (GoogleWelcome, the `googleOnly` switch).
// Parity pass 1 (docs/parity, 10 Dec 2026): rebuilt from web's measured layout at 62d2cf4, 412 x 915, Day and Night
// (docs/parity/evidence/web/62d2cf4/states/welcome). Every size below is web's own number; colours, sizes and fonts
// come from the generated tokens. What this pass does not settle is listed in docs/parity/screens/SCR-C-OtpSheet.md.
// The ways to sign in are web's (epic 1953, the owner's frames of 6 Dec 2026, live in the Play app on 10 Dec 2026): email,
// Google, mobile, in that order; the last one shown is the filled button; every mark starts on one line. With only Google
// it is the one-tap welcome. An older note here said Google is last; web's later design replaced it.
import React, { useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { GoogleG, InkBusyBar, InkGoogleButton, InkWelcome, restStyle, useInk, usePageSize, welcomeKicker, welcomeLayout, type InkTokens } from "@goserve/ui-components";
import Svg, { Path, Rect } from "react-native-svg";
import { SignInSteps, showPhone } from "./SignInSteps";
import { apiClient, googleWebClientId, liveAuth } from "@goserve/api-client";
import { askGoogle } from "@goserve/native-google";

export interface WelcomeScreenProps {
  onVerified: (phone: string, name?: string) => void;
  onOpenPhoneAuth?: () => void;
  onOpenEmail?: () => void;
  /** Web's two switches (settings rows email_login_on and otp_login_on). Both off (the default): only Google shows. */
  ways?: Partial<WelcomeWays>;
  /** The older name for ways.mobile. */
  otpLoginOn?: boolean;
  /** A sign-in that failed: one line over the buttons. */
  error?: string | null;
  /** CR-0009: the lost sign-in note (lostNote). */
  note?: string | null;
  /** Where the screen opens. The app never sets it; tests and previews do. */
  start?: { busy?: boolean };
}

/** Web 4cc3a72b (CR-0009): the wall after a lost sign-in says why, and that the bill is kept; only when it holds dishes. */
export const LOST_NOTE = "You were signed out. Sign in to place your order. Your bill is kept.";
export const lostNote = (billCount: number): string | null => (billCount > 0 ? LOST_NOTE : null);

/** Web's Ways: which ways beside Google are switched on. */
export type WelcomeWays = { email: boolean; mobile: boolean };
export type WelcomeWay = "email" | "google" | "mobile";
/** Web's order, and which button is the filled one: the last one shown (OtpSheet.tsx, step "ways"). */
export const welcomeWays = (ways: Partial<WelcomeWays>): { listed: WelcomeWay[]; last: WelcomeWay } => {
  const listed = [ways.email && "email", "google", ways.mobile && "mobile"].filter(Boolean) as WelcomeWay[];
  return { listed, last: listed[listed.length - 1] };
};
/**
 * The ways' numbers by the page's size (ui.css 1266 to 1292): every mark starts 107 left of the button's middle (never
 * less than 12 from its edge), inside the button's 1 px line; 12 between the buttons, 8 on a page 700 high or less; on a
 * page 560 high or less a pair keeps only its main button. `inner` is the buttons' width (the slip's inside).
 */
export const welcomeWaysFrame = (inner: number, pageHeight: number, count: number) => {
  const h = pageHeight > 0 ? pageHeight : 915;
  return { start: Math.max(12, (inner > 0 ? inner : 334) / 2 - 107), gap: h <= 700 ? 8 : 12, mainOnly: h <= 560 && count === 2 };
};

// Web's two line marks, 22 in a 32 box, stroke 1.8, round ends.
const WayMark: React.FC<{ color: string; children: React.ReactNode }> = ({ color, children }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{children}</Svg>
);
const MailMark = <><Rect x={3} y={5} width={18} height={14} rx={2} /><Path d="M3.5 7l8.5 6 8.5-6" /></>;
const PhoneMark = <><Rect x={7} y={2.5} width={10} height={19} rx={2.2} /><Path d="M11 18.3h2" /></>;


export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onVerified,
  onOpenPhoneAuth,
  onOpenEmail,
  ways,
  otpLoginOn = false,   // ponytail: no settings row read in native yet, so the caller's value (default off, as on web) stands. Upgrade: web lib/otpSwitch watchOtpSwitch.
  error = null,
  note = null,
  start,
}) => {
  const { listed, last } = welcomeWays(ways ?? { email: false, mobile: otpLoginOn });
  const single = listed.length === 1;
  const { width, height } = usePageSize();   // the page between the phone's bars, as web's rules mean it
  const { theme, tokens } = useInk();
  const s = useMemo(() => makeStyles(tokens), [tokens]);
  const [busy, setBusy] = useState(start?.busy ?? false);
  const waysFrame = welcomeWaysFrame(width - 78, height, listed.length);   // the slip's inside: the page less 2 x (20 + 1 + 18)
  const [way, setWay] = useState<"mobile" | "email" | null>(null);   // web: the steps replace the ways on the same page
  const [keptEmail, setKeptEmail] = useState("");   // CR-0023: the email typed before Other ways

  const [googleError, setGoogleError] = useState<string | null>(null);
  const handleGoogleSignIn = async () => {
    if (busy) return;   // CR-0007: one tap starts one sign-in
    setBusy(true);
    if (apiClient.live) {
      // Web lib/auth googleInApp (W6, ADR-029): Android's own account sheet, linked to the guest so their orders stay.
      setGoogleError(null);
      const r = await liveAuth.googleSignIn("link", () => askGoogle(googleWebClientId()), { mobile: listed.includes("mobile"), email: listed.includes("email") });
      setBusy(false);
      if (r.ok) { const w = await apiClient.signedIn(); onVerified(w?.phone ? showPhone(w.phone) : "", w?.name ?? undefined); }
      else if (r.message) setGoogleError(r.message);
      return;
    }
    // The stand-in for picture builds: the tap passes with a sample customer.
    setTimeout(() => {
      setBusy(false);
      onVerified("+91 98110 12345", "Satvik");
    }, 450);
  };
  const handleTriggerPhoneAuth = () => {
    if (onOpenPhoneAuth) onOpenPhoneAuth();
    else setWay("mobile");
  };

  if (way) {
    // Web OtpSheet's steps: mobile then code, or email then password; "Other ways to sign in" comes back here.
    return (
      <>
        <StatusBar style={theme === "night" ? "light" : "dark"} />
        <SignInSteps way={way} keptEmail={keptEmail} onWays={(e) => { if (e !== undefined) setKeptEmail(e); setWay(null); }} onVerified={(p) => onVerified(p ? showPhone(p) : "")} />
      </>
    );
  }

  return (
    <>
      <StatusBar style={theme === "night" ? "light" : "dark"} />
      <InkWelcome
        title="Sign in to start"
        error={googleError ?? error}
        busy={busy}
        note={note}
        fadeName   // owner frame A (note 2, D1, 20 Dec): no thali; the name fades in once; the card sits at the bottom
      >
          {single ? (
            <InkGoogleButton onPress={handleGoogleSignIn} busy={busy} />
          ) : (
            <View testID="welcome-ways" style={{ gap: waysFrame.gap }}>
              {listed.map((k) => {
                const filled = k === last;
                if (waysFrame.mainOnly && !filled) return null;   // a very short page keeps only the main button of a pair
                const words = k === "email" ? "Continue with email" : k === "google" ? "Continue with Google" : "Continue with mobile";
                const ink = filled ? tokens.color.mdOnPrimary : tokens.color.mdPrimary;
                const mine = k === "google" && busy;   // CR-0007: the tapped way keeps its words and fill, the bar fills along its foot
                const rest = busy && k !== "google";   // the other ways rest at 50% and do not react
                return (
                  <Pressable
                    key={k}
                    testID={k === "email" ? "email-signin-button" : k === "google" ? "google-signin-button" : "phone-signin-button"}
                    accessibilityRole="button"
                    accessibilityLabel={mine ? "Opening Google" : words}
                    accessibilityState={{ disabled: busy }}
                    aria-busy={mine}
                    onPress={k === "google" ? handleGoogleSignIn : k === "mobile" ? handleTriggerPhoneAuth : onOpenEmail ?? (() => setWay("email"))}
                    disabled={busy}
                    style={({ pressed }) => [s.wayButton, filled ? s.wayFilled : s.wayGhost, { paddingLeft: waysFrame.start }, mine && { overflow: "hidden" as const }, rest && restStyle, pressed && s.pressed]}
                  >
                    <View style={[s.wayMark, k === "google" && filled && s.wayChip]}>
                      {k === "google" ? <GoogleG /> : <WayMark color={ink}>{k === "email" ? MailMark : PhoneMark}</WayMark>}
                    </View>
                    <Text numberOfLines={1} style={[s.wayLabel, { color: ink }]}>{words}</Text>
                    {mine ? <InkBusyBar color={ink} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
      </InkWelcome>

    </>
  );
};


const makeStyles = (tokens: InkTokens) => StyleSheet.create(welcomeLayout(tokens) as any) as { [K in keyof ReturnType<typeof welcomeLayout>]: any };

export { welcomeKicker, welcomeLayout };
