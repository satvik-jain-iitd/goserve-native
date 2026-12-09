// Day and Night for every app, on Android and iPhone. The rule is web's own (app/src/lib/theme.ts at 62d2cf4, story H10):
// Day is the default at any hour and whatever the phone's own dark mode says; a person can pin Night in You > Look;
// the pin is kept under web's key "gs-theme". Part of foundation F4 (docs/parity).
import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ink, type InkTheme } from "@goserve/design-system";

export const THEME_KEY = "gs-theme";
export const DEFAULT_THEME: InkTheme = "day";
export const parseTheme = (v: string | null | undefined): InkTheme | null => (v === "day" || v === "night" ? v : null);

/** Where the pin is kept. The app passes the phone's saved-values store; a test passes a plain object. */
export interface ThemeStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function readPin(store: ThemeStore | null | undefined): InkTheme | null {
  try { return parseTheme(store?.getItem(THEME_KEY)); } catch { return null; }   // a store can be blocked
}
/** Pin Day or Night, or pass null to go back to the default (Day). */
export function writePin(store: ThemeStore | null | undefined, theme: InkTheme | null): void {
  try { if (theme) store?.setItem(THEME_KEY, theme); else store?.removeItem(THEME_KEY); } catch { /* the pin lasts for this visit only */ }
}
export const resolveTheme = (pin: InkTheme | null): InkTheme => pin ?? DEFAULT_THEME;

/** The colour for the phone's status bar and gesture bar: the page colour, as web sets its theme-color. */
export const barColor = (theme: InkTheme): string => ink(theme).color.cream;

export type InkTokens = ReturnType<typeof ink>;
export interface InkThemeValue {
  /** The theme in use. */
  theme: InkTheme;
  /** What the person pinned, or null when the default is in use. */
  pin: InkTheme | null;
  /** Web's tokens for this theme: `tokens.color.mdPrimary`, `tokens.size.gutter`, `tokens.shadow.elev1`. */
  tokens: InkTokens;
  pinTheme: (theme: InkTheme | null) => void;
}

const DAY: InkThemeValue = { theme: DEFAULT_THEME, pin: null, tokens: ink(DEFAULT_THEME), pinTheme: () => {} };
const InkThemeContext = createContext<InkThemeValue>(DAY);

export function InkThemeProvider({ store, children }: { store?: ThemeStore | null; children?: React.ReactNode }) {
  const [pin, setPin] = useState<InkTheme | null>(() => readPin(store));
  const pinTheme = useCallback((theme: InkTheme | null) => { writePin(store, theme); setPin(theme); }, [store]);
  const value = useMemo<InkThemeValue>(() => {
    const theme = resolveTheme(pin);
    return { theme, pin, tokens: ink(theme), pinTheme };
  }, [pin, pinTheme]);
  return <InkThemeContext.Provider value={value}>{children}</InkThemeContext.Provider>;
}

/** The theme and its tokens for the screen that calls it. */
export const useInk = (): InkThemeValue => useContext(InkThemeContext);

/** The phone's status bar for the theme in use: dark icons in Day, light at Night (web sets theme-color the same way). */
export const InkStatusBar: React.FC = () => {
  const { theme } = useInk();
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { StatusBar } = require("expo-status-bar") as typeof import("expo-status-bar");
  return <StatusBar style={theme === "night" ? "light" : "dark"} />;
};
