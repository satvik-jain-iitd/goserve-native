// The customer's first screen, state "welcome". Web: app/src/screens/OtpSheet.tsx (GoogleWelcome, the `googleOnly` switch).
// Parity pass 1 (docs/parity, 10 Dec 2026): rebuilt from web's measured layout at 62d2cf4, 412 x 915, Day and Night
// (docs/parity/evidence/web/62d2cf4/states/welcome). Every size below is web's own number; colours, sizes and fonts
// come from the generated tokens. What this pass does not settle is listed in docs/parity/screens/SCR-C-OtpSheet.md.
// Owner rule that wins over web: with the phone-code switch on, the two ways stack full width, Google (the main one) last, no "Or" line.
import React, { useMemo, useState } from "react";
import { View, Text, Pressable, Image, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { inkFont, type InkFontKind, type InkTheme } from "@goserve/design-system";
import { GoIcon, landingFrame, useInk, usePageSize, type InkTokens } from "@goserve/ui-components";
import Svg, { Path } from "react-native-svg";
import { THALI_MAX_HEIGHT, Thali } from "../components/Thali";
import { OtpSheet } from "./OtpSheet";

export interface WelcomeScreenProps {
  onVerified: (phone: string, name?: string) => void;
  onOpenPhoneAuth?: () => void;
  /** Web's otp_login_on switch. Off (the default): only Google shows. */
  otpLoginOn?: boolean;
  /** A sign-in that failed: one line over the buttons. */
  error?: string | null;
}

// The logo is inside the app, one file per theme, as on web (ui.css swaps the file at Night).
const LOGO: Record<InkTheme, number> = {
  day: require("../../assets/brand/lockup-day.png"),
  night: require("../../assets/brand/lockup-night.png"),
};

// Google's G, 20 x 20, as web draws it inside the white round chip.
const GoogleG: React.FC = () => (
  <Svg width={20} height={20} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>
);

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onVerified,
  onOpenPhoneAuth,
  otpLoginOn = false,   // ponytail: no settings row read in native yet, so the caller's value (default off, as on web) stands. Upgrade: web lib/otpSwitch watchOtpSwitch.
  error = null,
}) => {
  const insets = useSafeAreaInsets();
  const { width, height } = usePageSize();   // the page between the phone's bars, as web's rules mean it
  const frame = landingFrame(width, height);
  const { theme, tokens } = useInk();
  const s = useMemo(() => makeStyles(tokens), [tokens]);
  const [busy, setBusy] = useState(false);
  const [thaliRoom, setThaliRoom] = useState<number | null>(null);   // the height of the thali's room, once laid out
  const thaliTop = height > 0 && height <= 760 ? 0 : 48;
  const [showOtpSheet, setShowOtpSheet] = useState(false);

  const handleGoogleSignIn = () => {
    setBusy(true);
    // ponytail: no Google sign-in in native yet; the tap always passes with a sample customer. Upgrade: web lib/auth linkGoogle.
    setTimeout(() => {
      setBusy(false);
      onVerified("+91 98110 12345", "Satvik");
    }, 450);
  };
  const handleTriggerPhoneAuth = () => {
    if (onOpenPhoneAuth) onOpenPhoneAuth();
    else setShowOtpSheet(true);
  };

  return (
    // Web: padding-top is the logo's start (64; less on a short phone) plus the status bar; padding-bottom is 24 plus the gesture bar; the gutter is 20.
    <View style={[s.screen, { paddingTop: frame.firstTop + insets.top, paddingBottom: 24 + insets.bottom }]}>
      <StatusBar style={theme === "night" ? "light" : "dark"} />
      <Image testID="welcome-logo" accessibilityLabel="GoServe" source={LOGO[theme]} style={s.logo} resizeMode="contain" fadeDuration={0} />
      <Text style={[s.kicker, welcomeKicker(width)]}>Hot meals from our kitchen for you in 20 mins</Text>

      {/* The slip: one tall paper card that holds everything else, the thali included. */}
      <View testID="welcome-slip" style={[s.slip, { marginTop: frame.slipTop }]}>
        <Text accessibilityRole="header" style={s.title}>Sign in to start</Text>
        <Text style={s.sub}>Then: order alerts and your address.</Text>
        {/* .ui-welcome-thali: the room between the line above and the Terms line; the thali starts 48 into it (not on a phone
            760 high or less) and is as high as the room left, never over 248 */}
        <View testID="welcome-thali" onLayout={(e) => setThaliRoom(e.nativeEvent.layout.height)} style={[s.thali, { paddingTop: thaliTop }]}>
          <Thali height={Math.max(0, Math.min(THALI_MAX_HEIGHT, (thaliRoom ?? THALI_MAX_HEIGHT + thaliTop) - thaliTop))} />
        </View>

        <View style={s.foot}>
          {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
          <Text style={s.terms}>
            By continuing you agree to our <Text style={s.link}>Terms</Text> and <Text style={s.link}>Privacy</Text>
          </Text>

          {otpLoginOn && (
            <Pressable
              testID="phone-signin-button"
              accessibilityRole="button"
              accessibilityLabel="Sign in with mobile number"
              onPress={handleTriggerPhoneAuth}
              style={({ pressed }) => [s.phone, pressed && s.pressed]}
            >
              <GoIcon.Phone size={18} color={tokens.color.mdPrimary} />
              <Text style={s.phoneLabel}>Sign in with mobile number</Text>
            </Pressable>
          )}

          {/* Web's button has no busy look; the tap is only held back so that a second tap does nothing. */}
          <Pressable
            testID="google-signin-button"
            accessibilityRole="button"
            accessibilityLabel="Continue with Google"
            onPress={handleGoogleSignIn}
            disabled={busy}
            style={({ pressed }) => [s.google, pressed && s.pressed]}
          >
            <View style={s.way}>
              <View style={s.chip}><GoogleG /></View>
              <Text style={s.googleLabel}>Continue with Google</Text>
            </View>
          </Pressable>
        </View>
      </View>

      <OtpSheet
        visible={showOtpSheet}
        onClose={() => setShowOtpSheet(false)}
        onVerified={(verifiedPhone, verifiedName) => {
          setShowOtpSheet(false);
          onVerified(verifiedPhone, verifiedName);
        }}
      />
    </View>
  );
};

// The font file web would draw for this text, with its size and line box. Numbers are web's computed values.
const type = (kind: InkFontKind, weight: number, fontSize: number, lineHeight: number) => {
  const { exact: _exact, ...face } = inkFont(kind, weight, fontSize);
  return { ...face, fontSize, lineHeight, includeFontPadding: false } as const;
};

/**
 * Web's kicker on this screen by the phone's width (ui.css 515 to 520, story 1964): 12 with 0.04 em spacing where the
 * line fits (390 and wider); 11.667 with no spacing from 355 to 389; 10 at 354 and narrower. The line is 1.45 of the size.
 */
export const welcomeKicker = (width: number) => {
  const w = width > 0 ? width : 412;   // a width not known yet is taken as a normal phone
  const fontSize = w <= 354 ? 10 : w <= 389 ? 7 / 0.6 : Math.min(12, Math.max(10, (w - 40) * 0.0344));
  return { fontSize, lineHeight: fontSize * 1.45, letterSpacing: w <= 389 ? 0 : fontSize * 0.04 };
};

/** The screen's styles as plain numbers, so a test can hold them against web's measured values. */
export const welcomeLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    screen: { flex: 1, backgroundColor: color.mdBackground, paddingHorizontal: size.gutter },
    logo: { width: "100%", aspectRatio: 7 },                                        // web: a 7 to 1 box across the page, 372 x 53.14 at y 64
    // y 145; DM Mono 400 at 12 / 17.4, spacing 0.48 (412 wide); a narrower phone changes them: welcomeKicker
    kicker: { marginTop: 28, ...type("mono", 400, 12, 17.4), letterSpacing: 0.48, textAlign: "center", color: color.textMuted },
    // Web's paper starts at y 194.47 (its top line is drawn 8 above its box) and ends 24 above the bottom; a 1 px line on every side; no rounded corners.
    slip: {
      flex: 1, backgroundColor: color.card, borderWidth: 1, borderColor: color.mdOutlineVariant,
      paddingTop: 13, paddingHorizontal: 18, paddingBottom: 18, boxShadow: [...shadow.elev1],
    },
    title: { ...type("display", 800, 24, 24), letterSpacing: -0.48, textAlign: "center", color: color.mdOnSurface },   // y 208.5
    sub: { marginTop: 8, ...type("body", 400, 14, 20.3), textAlign: "center", color: color.textMuted },                   // y 240.5
    // web: the room starts 16 under the line above (y 276.83) and ends 16 above the Terms line; the thali's box is
    // 210.23 x 248, its top at y 324.83 (123 under the slip's top, as on the board)
    thali: { flex: 1, minHeight: 0, marginTop: 16, alignItems: "center", overflow: "hidden" },
    foot: { marginTop: 16 },
    error: { marginBottom: 12, ...type("body", 400, 14, 20.3), textAlign: "center", color: color.error },
    terms: { marginBottom: 16, ...type("body", 400, 13, 18.2), textAlign: "center", color: color.textMuted },             // y 782
    link: { color: color.mdOnSurface, textDecorationLine: "underline" },
    google: { height: size.tapBig, borderRadius: size.radiusS, backgroundColor: color.mdPrimary, alignItems: "center", justifyContent: "center" },   // 334 x 56 at y 816
    // The mark and the words, centred as one group. Google-only: the group is as wide as its words (measured as a phone draws
    // it: the words 165.92 wide from x 145.03). The fixed 214 start line (--gs-way-w) belongs to the screen with two ways.
    way: { flexDirection: "row", alignItems: "center" },
    chip: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.paper, alignItems: "center", justifyContent: "center", marginRight: 12 },
    googleLabel: { ...type("body", 600, 18, 26.1), color: color.mdOnPrimary },
    phone: {
      height: size.tapBig, marginBottom: 12, borderRadius: size.radiusS, borderWidth: 1, borderColor: color.mdOutline,
      flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12,
    },
    phoneLabel: { ...type("body", 600, 18, 26.1), color: color.mdPrimary },
    pressed: { transform: [{ scale: 0.97 }] },                                                                               // web: shrink to 0.97 (and 94% brightness, not applied yet)
  }) as const;

const makeStyles = (tokens: InkTokens) => StyleSheet.create(welcomeLayout(tokens) as any) as { [K in keyof ReturnType<typeof welcomeLayout>]: any };
