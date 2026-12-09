// The shared parts of web's landing pages (ui.css: .ui-landing, .ui-welcome, .ui-slip, .ui-btn), for every app on
// Android and iPhone. Every number is web's own, measured at 62d2cf4 (docs/parity/evidence/web/62d2cf4), and the
// colours, sizes and shadows come from the generated tokens. Part of foundation F3 (docs/parity).
import React from "react";
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { inkFont, type InkFontKind, type InkTheme } from "@goserve/design-system";
import { useInk, type InkTokens } from "./InkTheme";

/** The font file web would draw for this text, with its size and line box (web's computed values). */
export const inkType = (kind: InkFontKind, weight: number, fontSize: number, lineHeight: number) => {
  const { exact: _exact, ...face } = inkFont(kind, weight, fontSize);
  return { ...face, fontSize, lineHeight, includeFontPadding: false } as const;
};

// Web's own logo files (app/public/brand, 1477 x 246), one per theme, inside the app.
const LOGO: Record<InkTheme, number> = {
  day: require("../assets/brand/lockup-day.png"),
  night: require("../assets/brand/lockup-night.png"),
};

/** The GoServe logo for the theme in use. On a landing page web draws it 53 high across the page width. */
export const InkLogo: React.FC<{ testID?: string; style?: StyleProp<ImageStyle> }> = ({ testID, style }) => {
  const { theme } = useInk();
  return <Image testID={testID} accessibilityLabel="GoServe" source={LOGO[theme]} style={[{ width: "100%", height: 53 }, style]} resizeMode="contain" />;
};

/**
 * Web's rules for the size of the phone (ui.css 219, 891 to 898, 1094 to 1100, 1177 to 1184). Width and height are the
 * window's, in dp, as web's are the viewport's in CSS px.
 *   - the kicker is 2.9% of the width, never under 10 or over 13 (11.948 at 412), with a 1.45 line and 0.04 em spacing
 *   - the logo starts 64 below the status bar; 45 on a phone 700 high or less; 24 at 600 or less
 *   - the paper starts 33 under the kicker (web's 40, less the 7 its paper is drawn above its box); 17 at 600 or less
 *   - the paper is never shorter than web's least height (plus that 7): 420, or with a hero 480, 430 at 760 or less,
 *     396 at 600 or less. A shorter phone scrolls the page, as web does.
 */
export const landingFrame = (width: number, height: number, hero = false) => {
  const w = width > 0 ? width : 412, h = height > 0 ? height : 915;   // a size not known yet is taken as a tall phone
  const kicker = Math.min(13, Math.max(10, 0.029 * w));
  return {
    firstTop: h <= 600 ? 24 : h <= 700 ? 45 : 64,
    slipTop: (h <= 600 ? 24 : 40) - 7,
    slipMin: (!hero ? 420 : h <= 600 ? 396 : h <= 760 ? 430 : 480) + 7,
    kicker: { fontSize: kicker, lineHeight: kicker * 1.45, letterSpacing: kicker * 0.04 },
  };
};

/** The landing page's styles as plain numbers, so a test can hold them against web's measured values. */
export const landingLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    page: { flex: 1, backgroundColor: color.mdBackground },
    content: { flexGrow: 1, paddingHorizontal: size.gutter },
    // .ui-kicker: 20, 145, 372 x 17.5; DM Mono 400; its size, line and spacing come from landingFrame (the width)
    kicker: { marginTop: 28, ...inkType("mono", 400, 11.948, 17.3246), textAlign: "center", color: color.textMuted },
    // .ui-slip: the paper runs from y 195.5 to 24 above the bottom; a 1 px line; square corners; shadow --gs-elev-1
    slip: {
      flexGrow: 1, backgroundColor: color.card, borderWidth: 1, borderColor: color.mdOutlineVariant,
      paddingTop: 12, paddingHorizontal: 18, paddingBottom: 18, boxShadow: [...shadow.elev1],
    },
    // .ui-slip-title: 39, 208.5, 334 x 24; Bricolage 800 at 24 / 24, spacing -0.48
    title: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, textAlign: "center", color: color.mdOnSurface },
    // .ui-btn.big: 334 x 56, corners 6; words Anek Latin 600 at 18 / 26.1
    button: { height: size.tapBig, borderRadius: size.radiusS, flexDirection: "row", alignItems: "center", justifyContent: "center" },
    primary: { backgroundColor: color.mdPrimary },
    ghost: { borderWidth: 1, borderColor: color.mdOutline },   // web: 1 px of --md-outline, words in --md-primary
    disabled: { backgroundColor: color.disabledBg, borderWidth: 0 },
    label: { ...inkType("body", 600, 18, 26.1), textAlign: "center" },
    primaryLabel: { color: color.mdOnPrimary },
    ghostLabel: { color: color.mdPrimary },
    disabledLabel: { color: color.disabledText },
    pressed: { transform: [{ scale: 0.97 }] },   // web: shrink to 0.97 (and 94% brightness, not applied yet)
    waiting: { opacity: 0 },                       // web's .ui-await: the button keeps its place and is not there yet
  }) as const;

export interface InkLandingProps {
  /** The slip's heading, for example "Get order alerts". */
  title: string;
  /** What a screen reader calls the slip (web's aria-label). */
  label?: string;
  kicker?: string;
  /** The slip holds a hero placed from its top (web's .ui-hero-abs), so web keeps the paper taller. */
  hero?: boolean;
  testID?: string;
  children?: React.ReactNode;
}

/** Web's landing page: logo, kicker, and one tall paper slip that holds the rest. */
export const InkLanding: React.FC<InkLandingProps> = ({ title, label, kicker = "Hot meals from our kitchen for you in 20 mins", hero = false, testID, children }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { tokens } = useInk();
  const s = landingLayout(tokens);
  const f = landingFrame(width, height, hero);
  return (
    // Web: padding-top is the logo's start plus the status bar; padding-bottom is 24 plus the gesture bar; the gutter
    // is 20; the page scrolls when the phone is shorter than the paper's least height.
    <ScrollView
      testID={testID}
      style={s.page}
      contentContainerStyle={[s.content, { paddingTop: f.firstTop + insets.top, paddingBottom: 24 + insets.bottom }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      bounces={false}
      overScrollMode="never"
    >
      <InkLogo testID="landing-logo" />
      <Text style={[s.kicker, f.kicker]}>{kicker}</Text>
      <View testID="landing-slip" accessibilityLabel={label} style={[s.slip as ViewStyle, { marginTop: f.slipTop, minHeight: f.slipMin }]}>
        <Text accessibilityRole="header" style={s.title}>{title}</Text>
        {children}
      </View>
    </ScrollView>
  );
};

/**
 * The colour of a mark drawn on the soft-lime disc (web's .ui-bellbadge and .ui-pinbadge).
 * Day: web's own, the action colour. Night: OWNER RULE THAT WINS OVER WEB (DEC-25, 10 Dec 2026). Web at 62d2cf4 draws
 * the mark in --md-primary, which at Night is lime on a lime disc (1.03 to 1: it cannot be seen). The owner asked for
 * it to be fixed in both apps. Native uses the ink web itself uses on every other soft-lime surface at Night
 * (--md-on-tertiary, ui.css 797 and 932): 8.65 to 1. The same change is asked of web (docs/parity/prompts).
 */
export const badgeMarkColor = ({ theme, color }: InkTokens): string => (theme === "night" ? color.mdOnTertiary : color.mdPrimary);

/** Web's round soft-lime disc with one line icon in it: the alerts bell, the location pin, the staff sign-in pictures. */
export const InkBadge: React.FC<{ size?: number; testID?: string; children: (mark: { color: string }) => React.ReactNode }> = ({ size = 96, testID, children }) => {
  const { tokens } = useInk();
  return (
    <View testID={testID} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tokens.color.limeSoft, alignItems: "center", justifyContent: "center" }}>
      {children({ color: badgeMarkColor(tokens) })}
    </View>
  );
};

export interface InkButtonProps {
  label: string;
  onPress?: () => void;
  /** primary: filled. ghost: a 1 px line and coloured words. */
  variant?: "primary" | "ghost";
  disabled?: boolean;
  /** Web's .ui-await: the button keeps its place but is not shown or pressable yet. */
  waiting?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/** Web's big button (.ui-btn.big), 56 high. */
export const InkButton: React.FC<InkButtonProps> = ({ label, onPress, variant = "primary", disabled = false, waiting = false, testID, style }) => {
  const { tokens } = useInk();
  const s = landingLayout(tokens);
  const off = disabled && !waiting;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || waiting }}
      accessibilityElementsHidden={waiting}
      importantForAccessibility={waiting ? "no-hide-descendants" : "auto"}
      disabled={disabled || waiting}
      onPress={onPress}
      style={({ pressed }) => [s.button, variant === "ghost" ? s.ghost : s.primary, off && s.disabled, waiting && s.waiting, pressed && s.pressed, style]}
    >
      <Text style={[s.label, off ? s.disabledLabel : variant === "ghost" ? s.ghostLabel : s.primaryLabel]}>{label}</Text>
    </Pressable>
  );
};
