// The shared parts of web's landing pages (ui.css: .ui-landing, .ui-welcome, .ui-slip, .ui-btn), for every app on
// Android and iPhone. Every number is web's own, measured at 62d2cf4 (docs/parity/evidence/web/62d2cf4), and the
// colours, sizes and shadows come from the generated tokens. Part of foundation F3 (docs/parity).
import React, { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, Image, Pressable, ScrollView, Text, View, useWindowDimensions, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { inkFont, type InkFontKind, type InkTheme } from "@goserve/design-system";
import { ScrollCue } from "./ScrollCue";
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

/**
 * The logo's box for a page this wide: web's .ui-lockup is 7 wide to 1 high across the page inside the 20 gutters
 * (372 x 53.14 at 412). The height is given as a number: on Android an Image with a percent width and aspectRatio took
 * the picture's own size and drew the logo about 250 high (seen on the rig at 1844a09; a browser drew it right).
 */
export const logoBox = (pageWidth: number) => {
  const w = (pageWidth > 0 ? pageWidth : 412) - 40;
  return { width: w, height: w / 7 };
};

/** The GoServe logo for the theme in use, in web's 7 to 1 box, the picture fitted inside it. */
export const InkLogo: React.FC<{ testID?: string; style?: StyleProp<ImageStyle> }> = ({ testID, style }) => {
  const { theme } = useInk();
  const { width } = usePageSize();
  return <Image testID={testID} accessibilityLabel="GoServe" source={LOGO[theme]} style={[logoBox(width), style]} resizeMode="contain" fadeDuration={0} />;
};

/**
 * The size web's rules are written for: the page. In web's Android app on Android 14 and older the page sits between the
 * status bar and the gesture bar (the WebView is the whole content view and the theme only colours the bars:
 * ops/android/customer shell_theme.xml and LauncherActivity at 62d2cf4). The native window runs under both bars, so their
 * heights are taken off. Seen on the first Android picture (57df2cd, Android 14): the logo starts 64 under the status bar.
 * Not yet seen: Android 15 and newer, where Android draws web's app under the bars too (finding FND-0130).
 */
export const usePageSize = () => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return { width, height: height > 0 ? height - insets.top - insets.bottom : height };
};

/**
 * Web's rules for the size of the phone (ui.css 219, 891 to 898, 1094 to 1100, 1177 to 1184). Width and height are the
 * page's (usePageSize), in dp, as web's are the viewport's in CSS px.
 *   - the kicker is 2.9% of the width, never under 10 or over 13 (11.948 at 412), with a 1.45 line and 0.04 em spacing
 *   - the logo starts 64 below the status bar; 45 on a phone 700 high or less; 24 at 600 or less
 *   - the paper starts 32 under the kicker: web's 40, less the 8 its paper's top edge is drawn above its box
 *     (.ui-slip::before, ui.css 57 and 938; measured as a phone draws it: the line is at y 194.47); 16 at 600 or less
 *   - the paper is never shorter than web's least height (plus that 8): 420, or with a hero 480, 430 at 760 or less,
 *     396 at 600 or less. A shorter phone scrolls the page, as web does.
 */
export const landingFrame = (width: number, height: number, hero = false) => {
  const w = width > 0 ? width : 412, h = height > 0 ? height : 915;   // a size not known yet is taken as a tall phone
  const kicker = Math.min(13, Math.max(10, 0.029 * w));
  return {
    firstTop: h <= 600 ? 24 : h <= 700 ? 45 : 64,
    slipTop: (h <= 600 ? 24 : 40) - 8,
    slipMin: (!hero ? 420 : h <= 600 ? 396 : h <= 760 ? 430 : 480) + 8,
    kicker: { fontSize: kicker, lineHeight: kicker * 1.45, letterSpacing: kicker * 0.04 },
  };
};

/**
 * The paper slip's height for this page (usePageSize), edge to edge (its own 1 px lines included): what is left of the
 * page under the logo (a seventh of its width) and the kicker, never less than web's least height.
 */
export const landingSlipHeight = (width: number, height: number, hero = false) => {
  const f = landingFrame(width, height, hero);
  const w = width > 0 ? width : 412, h = height > 0 ? height : 915;
  return Math.max(f.slipMin, h - f.firstTop - (w - 40) / 7 - 28 - f.kicker.lineHeight - f.slipTop - 24);
};

/**
 * Web's round disc with one icon (.ui-bellbadge, .ui-pinbadge with .ui-hero-abs), by the phone's height (ui.css 899, 1177 to
 * 1184): 96 wide with a 48 icon, 220 from the slip's top; on a phone 760 high or less 70 with a 36 icon at 203; at 600 or
 * less at 149. Web measures from the slip's box, which starts 8 below the paper's top edge; native's slip starts at the
 * edge with a 1 px line, so 7 is added (WEB_TOP).
 */
export const WEB_TOP = 7;
export const landingBadge = (height: number) => {
  const h = height > 0 ? height : 915;
  const short = h <= 760;
  return { top: (h <= 600 ? 149 : short ? 203 : 220) + WEB_TOP, size: short ? 70 : 96, icon: short ? 36 : 48 };
};

/**
 * A waiting (disabled) main button's 1 px inner edge; the size does not change. Night: --gs-gray (web CR-0012, 6b068867;
 * was the muted words' colour). Day: the disabled words at 55% (web CR-0025, 8028c403).
 */
export const offEdge = ({ theme, color }: Pick<InkTokens, "theme" | "color">) =>
  ({ borderWidth: 1, borderColor: theme === "night" ? color.gray : `${color.disabledText}8c` }) as const;

/** The landing page's styles as plain numbers, so a test can hold them against web's measured values. */
export const landingLayout = ({ theme, color, size, shadow }: InkTokens) =>
  ({
    page: { flex: 1, backgroundColor: color.mdBackground },
    content: { flexGrow: 1, paddingHorizontal: size.gutter },
    // .ui-kicker: 20, 145, 372 x 17.5; DM Mono 400; its size, line and spacing come from landingFrame (the width)
    kicker: { marginTop: 28, ...inkType("mono", 400, 11.948, 17.3246), textAlign: "center", color: color.textMuted },
    // .ui-slip: the paper runs from y 194.47 to 24 above the bottom; a 1 px line; square corners; shadow --gs-elev-1
    slip: {
      flexGrow: 1, backgroundColor: color.card, borderWidth: 1, borderColor: color.mdOutlineVariant,
      paddingTop: 13, paddingHorizontal: 18, paddingBottom: 18, boxShadow: [...shadow.elev1],
    },
    // .ui-slip-head (staff pages): the app's name left, a word right; DM Mono 400 at 12 / 17.4, muted; 12 above the title
    head: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
    headText: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    headGap: { height: 12 },
    // .ui-slip-title: 39, 208.5, 334 x 24; Bricolage 800 at 24 / 24, spacing -0.48
    title: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, textAlign: "center", color: color.mdOnSurface },
    // .ui-btn.big: 334 x 56, corners 6; words Anek Latin 600 at 18 / 26.1
    button: { height: size.tapBig, borderRadius: size.radiusS, flexDirection: "row", alignItems: "center", justifyContent: "center" },
    primary: { backgroundColor: color.mdPrimary },
    ghost: { borderWidth: 1, borderColor: color.mdOutline },   // web: 1 px of --md-outline, words in --md-primary
    // CR-0026 (web b4f22419): the walnut fill in both looks, white words; in Night a 1.5 light walnut edge inside (a border sits inside)
    danger: { backgroundColor: color.mdErrorFill, borderWidth: theme === "night" ? 1.5 : 0, borderColor: color.error },
    ghostDanger: { borderWidth: 1, borderColor: color.mdError },
    disabled: { backgroundColor: color.disabledBg, ...offEdge({ theme, color }) },
    label: { ...inkType("body", 600, 18, 26.1), textAlign: "center" },
    primaryLabel: { color: color.mdOnPrimary },
    ghostLabel: { color: color.mdPrimary },
    dangerLabel: { color: color.mdOnError },
    ghostDangerLabel: { color: color.mdError },
    disabledLabel: { color: color.disabledText },
    pressed: { transform: [{ scale: 0.97 }] },   // web: shrink to 0.97 (and 94% brightness, not applied yet)
    waiting: { opacity: 0 },                       // web's .ui-await: the button keeps its place and is not there yet
  }) as const;

export interface InkLandingProps {
  /** The slip's heading, for example "Get order alerts". */
  title?: string;
  /** Staff pages (web's StaffLanding): the app's name and a word on the right, over the title. */
  head?: { app: string; right: string };
  /** What a screen reader calls the slip (web's aria-label). */
  label?: string;
  /** The line under the logo; null: no line (web's founder letter), the paper then starts 50 under the logo. */
  kicker?: string | null;
  /** The slip holds a hero placed from its top (web's .ui-hero-abs), so web keeps the paper taller. */
  hero?: boolean;
  testID?: string;
  children?: React.ReactNode;
}

/** Web's landing page: logo, kicker, and one tall paper slip that holds the rest. */
export const InkLanding: React.FC<InkLandingProps> = ({ title, head, label, kicker = "Hot meals from our kitchen for you in 20 mins", hero = false, testID, children }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = usePageSize();
  const { tokens } = useInk();
  const s = landingLayout(tokens);
  const f = landingFrame(width, height, hero);
  return (
    // Web: padding-top is the logo's start plus the status bar; padding-bottom is 24 plus the gesture bar; the gutter
    // is 20; the page scrolls when the phone is shorter than the paper's least height. CR-0024: the shared cue; it meets the page's foot.
    <ScrollCue testID="landing-cue" style={s.page}>{(cue) => (
    <ScrollView
      {...cue}
      testID={testID}
      style={s.page}
      contentContainerStyle={[s.content, { paddingTop: f.firstTop + insets.top, paddingBottom: 24 + insets.bottom }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      bounces={false}
      overScrollMode="never"
    >
      <InkLogo testID="landing-logo" />
      {kicker === null ? <View style={{ height: 18 }} /> : <Text style={[s.kicker, f.kicker]}>{kicker}</Text>}
      <View testID="landing-slip" accessibilityLabel={label} style={[s.slip as ViewStyle, { marginTop: f.slipTop, minHeight: f.slipMin }]}>
        {head && (
          <>
            <View testID="landing-slip-head" style={s.head as ViewStyle}>
              <Text numberOfLines={1} style={[s.headText, { flexShrink: 1 }]}>{head.app}</Text>
              {head.right ? <Text numberOfLines={1} style={s.headText}>{head.right}</Text> : null}
            </View>
            {title ? <View style={s.headGap} /> : null}
          </>
        )}
        {title ? <Text accessibilityRole="header" style={s.title}>{title}</Text> : null}
        {children}
      </View>
    </ScrollView>
    )}</ScrollCue>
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
  /** primary: filled. ghost: a 1 px line and coloured words. danger: filled in the error colour (web .ui-btn.danger).
   *  ghostDanger: the line and the words in the error colour (web .ui-btn.ghost.danger). */
  variant?: "primary" | "ghost" | "danger" | "ghostDanger";
  /** web's .ui-btn.danger-fill:disabled keeps its red and fades (0.5; 0.4 in the order and danger sheets); every other button turns the disabled grey. */
  offOpacity?: number;
  disabled?: boolean;
  /** Web's .ui-await: the button keeps its place but is not shown or pressable yet. */
  waiting?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  /** An icon before the words, in the words' colour (web: 8 between them). */
  icon?: (color: string) => React.ReactNode;
  /** What a screen reader says, when it is more than the words (web's aria-label, for example "Start GS-A1"). */
  accessibilityLabel?: string;
  /** Web's .is-busy (CR-0007): the words and fill stay, the busy bar fills along the bottom, a press does nothing. */
  busy?: boolean;
  /** What a screen reader says while busy, for example "Sending code". */
  busyLabel?: string;
  /** Another button is busy (web [data-busy], CR-0007): this one keeps its look at 50% and does not react. */
  resting?: boolean;
}

/** The rest look while another button is busy (web CR-0007): half seen, no touch. */
export const restStyle = { opacity: 0.5 } as const;

/** Rests anything inside it (a link line, a field) while a button is busy: 50% and no touch. */
export const InkRest: React.FC<{ on: boolean; children?: React.ReactNode }> = ({ on, children }) =>
  on ? <View pointerEvents="none" style={restStyle}>{children}</View> : <>{children}</>;

/** The busy bar's fill (web 4cc3a72b ui-busy-fill): toward 90% in 3 s; reduce motion: it stands at 90%. */
export const busyFill = (calm: boolean) => ({ from: calm ? 0.9 : 0, to: 0.9, duration: calm ? 0 : 3000 });

/** Web's .ui-busy-bar: 3 dp along the bottom edge inside the button, in its words' colour, fast then slower. */
export const InkBusyBar: React.FC<{ color: string }> = ({ color }) => {
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let gone = false;
    const run = (calm: boolean) => {
      if (gone) return;
      const f = busyFill(calm);
      fill.setValue(f.from);
      if (f.duration) Animated.timing(fill, { toValue: f.to, duration: f.duration, easing: Easing.bezier(0.1, 0.7, 0.3, 1), useNativeDriver: true }).start();
    };
    AccessibilityInfo.isReduceMotionEnabled().then(run).catch(() => run(true));
    return () => { gone = true; fill.stopAnimation(); };
  }, [fill]);
  // ponytail: scaleX from the left edge, so the native driver can run it; web's 3 dp rounded right end is left out.
  return <Animated.View testID="busy-bar" pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, backgroundColor: color, transformOrigin: "left", transform: [{ scaleX: fill }] }} />;
};

/** Web's big button (.ui-btn.big), 56 high. */
export const InkButton: React.FC<InkButtonProps> = ({ label, onPress, variant = "primary", disabled = false, waiting = false, testID, style, icon, accessibilityLabel, offOpacity = 0.5, busy = false, busyLabel, resting = false }) => {
  const { tokens } = useInk();
  const s = landingLayout(tokens);
  const off = disabled && !waiting && !busy;
  const words = (off && variant !== "danger" ? s.disabledLabel : variant === "ghost" ? s.ghostLabel : variant === "danger" ? s.dangerLabel : variant === "ghostDanger" ? s.ghostDangerLabel : s.primaryLabel).color;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={(busy && busyLabel) || (accessibilityLabel ?? label)}
      accessibilityState={{ disabled: disabled || waiting || busy || resting }}
      aria-busy={busy}
      accessibilityElementsHidden={waiting}
      importantForAccessibility={waiting ? "no-hide-descendants" : "auto"}
      disabled={disabled || waiting || busy || resting}
      onPress={onPress}
      style={({ pressed }) => [s.button, variant === "ghost" ? s.ghost : variant === "danger" ? s.danger : variant === "ghostDanger" ? s.ghostDanger : s.primary, off && (variant === "danger" ? { opacity: offOpacity } : s.disabled), waiting && s.waiting, busy && { overflow: "hidden" as const }, resting && restStyle, pressed && s.pressed, style]}
    >
      {icon ? <View style={{ marginRight: 8 }}>{icon(words)}</View> : null}
      <Text style={[s.label, { color: words }]}>{label}</Text>
      {busy ? <InkBusyBar color={words} /> : null}
    </Pressable>
  );
};
