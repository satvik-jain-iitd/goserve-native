// Web's welcome page (OtpSheet.tsx WelcomeFrame and GoogleWelcome, ui.css .ui-welcome at 62d2cf4), for the customer's
// sign-in and the kitchen's and rider's: logo, kicker, one tall slip with a title, a line, a picture in the middle, the Terms
// line and the buttons. Moved here from the customer's WelcomeScreen (parity pass 2) so the staff apps share every pixel.
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Linking, Pressable, Text, TextInput, View, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { InkBadge, InkLogo, inkType, landingFrame, usePageSize } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";
import { useInkMotion } from "./InkMotion";
import { InkBusyBar, InkButton, InkRest, restStyle } from "./InkLanding";
import { FontFamilies, Palette, Radius, Spacing } from "@goserve/design-system";

// Google's G, 20 x 20, as web draws it inside the white round chip.
export const GoogleG: React.FC = () => (
  <Svg width={20} height={20} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>
);

/**
 * Web's kicker on this screen by the phone's width (ui.css 515 to 520, story 1964): 12 with 0.04 em spacing where the
 * line fits (390 and wider); 11.667 with no spacing from 355 to 389; 10 at 354 and narrower. The line is 1.45 of the size.
 */
export const welcomeKicker = (width: number) => {
  const w = width > 0 ? width : 412;   // a width not known yet is taken as a normal phone
  const fontSize = w <= 354 ? 10 : w <= 389 ? 7 / 0.6 : Math.min(12, Math.max(10, (w - 40) * 0.0344));
  return { fontSize, lineHeight: fontSize * 1.45, letterSpacing: w <= 389 ? 0 : fontSize * 0.04 };
};

/** Web's Terms and Privacy pages (origin/main app/public/terms, privacy) on web's live host (twa-manifest host). Owner D7, 20 Dec. */
export const WEB_PAGES = { terms: "https://goserve-app.pages.dev/terms/", privacy: "https://goserve-app.pages.dev/privacy/" } as const;
/** Web 4cc3a72b (CR-0006): each link gets a 48 x 48 area centred on its word: 18.2 + 2 x 15 high; the words are 32 or more
 *  wide, so 8 a side. The area ends 1 above the first button (the line sits 16 over it). */
export const termsHit = { top: 15, bottom: 15, left: 8, right: 8 } as const;

/** The Terms line: the words flow as one centred line; Terms and Privacy open web's pages (owner D7). */
const TermsLine: React.FC<{ s: ReturnType<typeof welcomeLayout> }> = ({ s }) => {
  const words = { ...s.terms, marginBottom: 0 } as TextStyle;
  const link = (key: keyof typeof WEB_PAGES, label: string) => (
    <Pressable testID={`welcome-${key}`} accessibilityRole="link" accessibilityLabel={label} hitSlop={termsHit} onPress={() => void Linking.openURL(WEB_PAGES[key]).catch(() => {})}>
      <Text style={[words, s.link]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginBottom: s.terms.marginBottom }}>
      <Text style={words}>By continuing you agree to our </Text>
      {link("terms", "Terms")}
      <Text style={words}> and </Text>
      {link("privacy", "Privacy")}
    </View>
  );
};

/** The screen's styles as plain numbers, so a test can hold them against web's measured values. */
export const welcomeLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    screen: { flex: 1, backgroundColor: color.mdBackground, paddingHorizontal: size.gutter },
    logo: {},   // the box is logoBox(page width): web's 7 to 1 across the page, 372 x 53.14 at 412                                        // web: a 7 to 1 box across the page, 372 x 53.14 at y 64
    // y 145; DM Mono 400 at 12 / 17.4, spacing 0.48 (412 wide); a narrower phone changes them: welcomeKicker
    kicker: { marginTop: 28, ...inkType("mono", 400, 12, 17.4), letterSpacing: 0.48, textAlign: "center", color: color.textMuted },
    // Web's paper starts at y 194.47 (its top line is drawn 8 above its box) and ends 24 above the bottom; a 1 px line on every side; no rounded corners.
    slip: {
      flex: 1, backgroundColor: color.card, borderWidth: 1, borderColor: color.mdOutlineVariant,
      paddingTop: 13, paddingHorizontal: 18, paddingBottom: 18, boxShadow: [...shadow.elev1],
    },
    title: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, textAlign: "center", color: color.mdOnSurface },   // y 208.5
    sub: { marginTop: 8, ...inkType("body", 400, 14, 20.3), textAlign: "center", color: color.textMuted },                   // y 240.5
    // web: the room starts 16 under the line above (y 276.83) and ends 16 above the Terms line; the thali's box is
    // 210.23 x 248, its top at y 324.83 (123 under the slip's top, as on the board)
    thali: { flex: 1, minHeight: 0, marginTop: 16, alignItems: "center", overflow: "hidden" },
    // With no picture (the customer's welcome, owner frame A of 20 Dec): the slip is as tall as what it holds, at the bottom.
    slipAtFoot: { marginTop: "auto" },
    foot: { marginTop: 16 },
    error: { marginBottom: 12, ...inkType("body", 600, 14, 20.3), textAlign: "center", color: color.error },   // web ui-field-error, 600 (CR-0008)
    // web .ui-welcome-note (CR-0009): news, not an error, in the error line's place, in the colour of body text
    note: { marginBottom: 12, ...inkType("body", 600, 14, 20.3), textAlign: "center", color: color.mdOnSurface },
    terms: { marginBottom: 16, ...inkType("body", 400, 13, 18.2), textAlign: "center", color: color.textMuted },             // y 782
    link: { color: color.mdOnSurface, textDecorationLine: "underline" },
    google: { height: size.tapBig, borderRadius: size.radiusS, backgroundColor: color.mdPrimary, alignItems: "center", justifyContent: "center" },   // 334 x 56 at y 816
    // The mark and the words, centred as one group. Google-only: the group is as wide as its words (measured as a phone draws
    // it: the words 165.92 wide from x 145.03). The fixed 214 start line (--gs-way-w) belongs to the screen with two ways.
    way: { flexDirection: "row", alignItems: "center" },
    chip: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.paper, alignItems: "center", justifyContent: "center", marginRight: 12 },
    googleLabel: { ...inkType("body", 600, 18, 26.1), color: color.mdOnPrimary },
    // The screen with the ways (.ui-ways): 56 high, a 1 px line on every button (clear on the filled one) so all marks
    // start on one line; the mark in a 32 box, 12, then the words. Measured: buttons at y 680, 748, 816; words from x 144.
    wayButton: { height: size.tapBig, borderRadius: size.radiusS, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-start" },
    wayGhost: { borderColor: color.mdOutline },
    wayFilled: { borderColor: "transparent", backgroundColor: color.mdPrimary },
    wayMark: { width: 32, height: 32, marginRight: 12, alignItems: "center", justifyContent: "center" },
    wayChip: { borderRadius: 16, backgroundColor: color.paper },   // Google as the filled button keeps its white round chip
    wayLabel: { ...inkType("body", 600, 18, 26.1) },
    pressed: { transform: [{ scale: 0.97 }] },                                                                               // web: shrink to 0.97 (and 94% brightness, not applied yet)
  }) as const;

export interface InkWelcomeProps {
  kicker?: string;
  title: string;
  /** The line under the title; none on the customer's welcome (owner note 4, 20 Dec). */
  sub?: string;
  /** The picture in the room between the line and the Terms line. `room` is the room's height once laid out, `top` the
   *  gap web leaves at its top (48; 0 on a page 760 high or less). None: no room, and the slip sits at the bottom. */
  art?: (room: { height: number | null; top: number }) => React.ReactNode;
  /** The GoServe name fades in once on open (owner frame A, 20 Dec). */
  fadeName?: boolean;
  error?: string | null;
  /** News in the error line's place (CR-0009); an error wins. */
  note?: string | null;
  /** A sign-in is under way (web [data-busy], CR-0007): the Terms line rests. */
  busy?: boolean;
  /** The buttons under the Terms line. */
  children: React.ReactNode;
  testID?: string;
}

/** Web's WelcomeFrame (OtpSheet.tsx): the logo, the kicker and the one paper slip. The sign-in steps put their own body in it. */
export const InkWelcomeFrame: React.FC<{ kicker?: string; children: React.ReactNode; testID?: string }> = ({ kicker = "Hot meals from a kitchen near you", children, testID }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = usePageSize();
  const frame = landingFrame(width, height);
  const { tokens } = useInk();
  const s = welcomeLayout(tokens);
  return (
    <View testID={testID} style={[s.screen as ViewStyle, { paddingTop: frame.firstTop + insets.top, paddingBottom: 24 + insets.bottom }]}>
      <InkLogo testID="welcome-logo" />
      <Text style={[s.kicker, welcomeKicker(width)]}>{kicker}</Text>
      <View testID="welcome-slip" accessibilityLabel="Welcome" style={[s.slip as ViewStyle, { marginTop: frame.slipTop }]}>{children}</View>
    </View>
  );
};

/** The name's one fade on the welcome (owner frame A, 20 Dec): opacity only, done well under 1 s; reduce motion: none. */
export const welcomeNameFade = (reduce: boolean) => (reduce ? { from: 1, duration: 0 } : { from: 0, duration: 600 });

export const InkWelcome: React.FC<InkWelcomeProps> = ({ kicker = "Hot meals from a kitchen near you", title, sub, art, fadeName = false, error, note, busy = false, children, testID }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = usePageSize();   // the page between the phone's bars, as web's rules mean it
  const frame = landingFrame(width, height);
  const { tokens } = useInk();
  const s = welcomeLayout(tokens);
  const [room, setRoom] = useState<number | null>(null);
  const top = height > 0 && height <= 760 ? 0 : 48;
  const { still } = useInkMotion();
  const name = useRef(new Animated.Value(fadeName && !still ? 0 : 1)).current;
  useEffect(() => {
    if (!fadeName || still) return;
    let gone = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (gone) return;
      const f = welcomeNameFade(reduce);
      if (!f.duration) name.setValue(1);
      else Animated.timing(name, { toValue: 1, duration: f.duration, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    }).catch(() => name.setValue(1));
    return () => { gone = true; };
  }, [fadeName, still, name]);
  const { flex: _grow, ...slipBody } = s.slip;   // with no picture the slip does not grow
  return (
    // Web: padding-top is the logo's start (64; less on a short phone) plus the status bar; padding-bottom is 24 plus the gesture bar; the gutter is 20.
    <View testID={testID} style={[s.screen as ViewStyle, { paddingTop: frame.firstTop + insets.top, paddingBottom: 24 + insets.bottom }]}>
      <Animated.View style={{ opacity: name }}><InkLogo testID="welcome-logo" /></Animated.View>
      <Text style={[s.kicker, welcomeKicker(width)]}>{kicker}</Text>
      <View testID="welcome-slip" accessibilityLabel="Welcome" style={art ? [s.slip as ViewStyle, { marginTop: frame.slipTop }] : [slipBody as ViewStyle, s.slipAtFoot as ViewStyle]}>
        <Text accessibilityRole="header" style={s.title}>{title}</Text>
        {sub ? <Text style={s.sub}>{sub}</Text> : null}
        {art ? (
          <View testID="welcome-thali" onLayout={(e) => setRoom(e.nativeEvent.layout.height)} style={[s.thali as ViewStyle, { paddingTop: top }]}>
            {art({ height: room, top })}
          </View>
        ) : null}
        <View style={s.foot}>
          {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : note ? <Text accessibilityLiveRegion="polite" style={s.note}>{note}</Text> : null}
          <InkRest on={busy}><TermsLine s={s} /></InkRest>
          {children}
        </View>
      </View>
    </View>
  );
};

/**
 * The one filled Google button (web's SignIn, big and filled). `mark`: the white round chip with the G, as on the welcome
 * pages; the admin's page has none (SignIn without mark). Busy (web CR-0007): the words and fill stay, the busy bar fills along
 * the bottom, a second tap does nothing, a screen reader hears "Opening Google".
 */
export const InkGoogleButton: React.FC<{ onPress: () => void; busy?: boolean; busyLabel?: string; resting?: boolean; mark?: boolean; testID?: string }> = ({ onPress, busy = false, busyLabel = "Opening Google", resting = false, mark = true, testID = "google-signin-button" }) => {
  const { tokens } = useInk();
  const s = welcomeLayout(tokens);
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={busy ? busyLabel : "Continue with Google"} accessibilityState={{ disabled: busy || resting }} aria-busy={busy} onPress={onPress} disabled={busy || resting} style={({ pressed }) => [s.google as ViewStyle, busy && { overflow: "hidden" as const }, resting && restStyle, pressed && s.pressed]}>
      <View style={s.way as ViewStyle}>
        {mark ? <View style={s.chip as ViewStyle}><GoogleG /></View> : null}
        <Text style={s.googleLabel}>Continue with Google</Text>
      </View>
      {busy ? <InkBusyBar color={s.googleLabel.color} /> : null}
    </Pressable>
  );
};

/**
 * The kitchen's and rider's picture on the welcome (web LineIcons.tsx): a line icon on the soft-lime disc, 96 wide with a
 * 48 icon, on the thali's centre line: 76 into the room after its 48 gap (ui.css 1170), 0 on a page 760 high or less.
 */
export const welcomeDisc = (pageHeight: number) => ({ marginTop: pageHeight > 0 && pageHeight <= 760 ? 0 : 76, size: 96, icon: 48 });

// Web's two line icons (LineIcons.tsx): 24 grid, stroke 1.8, round ends.
const KADHAI = <><Path d="M3 12h18" /><Path d="M4 12c0 4 3 7 8 7s8-3 8-7" /><Path d="M2 12h2M20 12h2" /><Path d="M9 8c-1-1 1-2 0-3M15 8c-1-1 1-2 0-3" /></>;
const SCOOTER = <><Circle cx={6} cy={17} r={2.5} /><Circle cx={18} cy={17} r={2.5} /><Path d="M8.5 17H15M18 17l-2-9h-2.5M13 8" /><Path d="M5 8h5v5H5z" /></>;

export interface StaffWelcomeProps {
  app: "kitchen" | "rider";
  onSignIn: () => void;
  busy?: boolean;
  error?: string | null;
  testID?: string;
}

/** Web's kitchen and rider sign-in (GoogleWelcome with KadhaiIcon or ScooterIcon): the customer's welcome with a line picture. */
export const StaffWelcome: React.FC<StaffWelcomeProps> = ({ app, onSignIn, busy, error, testID }) => {
  const { height } = usePageSize();
  const disc = welcomeDisc(height);
  const words = app === "kitchen"
    ? { kicker: "Kitchen app · tickets in, food out", title: "Sign in to cook", sub: "Then: new orders ring on this phone." }
    : { kicker: "Rider app · one delivery at a time", title: "Sign in to ride", sub: "Then: your next delivery shows here." };
  return (
    <InkWelcome {...words} error={error} busy={busy} testID={testID} art={() => (
      <View style={{ marginTop: disc.marginTop }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <InkBadge testID={`${app}-signin-picture`} size={disc.size}>
          {(mark) => <Svg width={disc.icon} height={disc.icon} viewBox="0 0 24 24" fill="none" stroke={mark.color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{app === "kitchen" ? KADHAI : SCOOTER}</Svg>}
        </InkBadge>
      </View>
    )}>
      <InkGoogleButton testID={`${app}-signin-button`} onPress={onSignIn} busy={busy} />
    </InkWelcome>
  );
};

/** test only; remove before production launch (owner, 14 Dec). The CI picture run (android-shots.yml, live) signs the E2E staff
 *  account in here, under the staff welcome; a build without EXPO_PUBLIC_E2E_SIGNIN=1 never draws it, and phone builds refuse
 *  the flag. The gate passes the sign-in call (liveAuth.emailSignIn). testIDs: <app>-e2e-email, -password, -continue. */
export const StaffE2ESignIn: React.FC<{ app: "kitchen" | "rider" | "admin"; busy: boolean; onSignIn: (email: string, password: string) => void }> = ({ app, busy, onSignIn }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const input = { minHeight: 44, borderWidth: 1, borderColor: Palette.borderMuted, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, fontFamily: FontFamilies.body, fontSize: 16, color: Palette.ink, backgroundColor: Palette.white };
  return (
    <View style={{ gap: Spacing.sm, paddingHorizontal: Spacing.base, paddingBottom: Spacing.base }}>
      <TextInput testID={`${app}-e2e-email`} accessibilityLabel="Test email" style={input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Test email" />
      <TextInput testID={`${app}-e2e-password`} accessibilityLabel="Test password" style={input} value={password} onChangeText={setPassword} autoCapitalize="none" secureTextEntry placeholder="Test password" />
      <InkButton testID={`${app}-e2e-continue`} label="Continue" onPress={() => onSignIn(email.trim(), password)} disabled={busy || !email || !password} />
    </View>
  );
};

/** E4: an email cut to its first letter and domain, for pictures that end up on a shared branch: "a•••@example.com".
 *  No @ gives the first letter only; empty or not a string gives "•••". */
export const maskEmail = (email: unknown): string => {
  const s = typeof email === "string" ? email.trim() : "";
  if (!s) return "•••";
  const at = s.lastIndexOf("@");
  return at > 0 ? `${s[0]}•••${s.slice(at)}` : `${s[0]}•••`;
};
// test only; remove before production launch (owner, 14 Dec): the test-only build masks the staff emails and names it draws.
const e2eBuild = () => process.env.EXPO_PUBLIC_E2E_SIGNIN === "1";
/** A staff email as a screen shows it: exactly as given, or masked in the test-only build (EXPO_PUBLIC_E2E_SIGNIN=1). */
export const shownEmail = (email: string | null | undefined): string | null | undefined => (e2eBuild() && email ? maskEmail(email) : email);
/** A staff name as a screen shows it: exactly as given, or its first letter in the test-only build. */
export const shownName = (name: string): string => (e2eBuild() && name ? `${name.trim()[0] ?? ""}•••` : name);
