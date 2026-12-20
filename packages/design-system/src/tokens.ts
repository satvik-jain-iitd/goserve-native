export type ThemeMode = "day" | "night";

export interface ColorTokens {
  readonly background: string;
  readonly surface: string;
  readonly surfaceRaised: string;
  readonly surfaceVariant: string;
  readonly sage: string;
  readonly ink: string;
  readonly textMuted: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly secondary: string;
  readonly onSecondary: string;
  readonly accentYellow: string;
  readonly accentLime: string;
  readonly accentLimeSoft: string;
  readonly outline: string;
  readonly outlineVariant: string;
  readonly borderSubtle: string;
  readonly earthDeep: string;
  readonly earthMid: string;
  readonly earthLight: string;
  readonly veg: string;
  readonly nonveg: string;
  readonly error: string;
  /** CR-0026: a fill that warns (danger button, note band, fail badge); white words on it in both looks. */
  readonly errorFill: string;
  readonly paper: string;
  readonly zigzag: string;
  // Status Colors (WCAG compliant)
  readonly statusPlaced: string;
  readonly statusPlacedBg: string;
  readonly statusAccepted: string;
  readonly statusAcceptedBg: string;
  readonly statusCooking: string;
  readonly statusCookingBg: string;
  readonly statusReady: string;
  readonly statusReadyBg: string;
  readonly statusOut: string;
  readonly statusOutBg: string;
  readonly statusDelivered: string;
  readonly statusDeliveredBg: string;
  readonly statusFailed: string;
  readonly statusFailedBg: string;
}

const themeDay: ColorTokens = {
  background: "#E4E6D9",     // GoServe Parchment Cream
  surface: "#FFFFFF",        // Clean elevated white card
  surfaceRaised: "#FFFFFF",
  surfaceVariant: "#F7F3EF", // Off-white soft surface
  sage: "#BFCFB4",           // Muted sage divider
  ink: "#263528",            // GoServe Forest Ink (Never pure black)
  textMuted: "#46524A",      // Earthy muted charcoal text
  primary: "#45654E",        // GoServe Deep Green primary action
  onPrimary: "#FFFFFF",
  secondary: "#7F9743",      // Olive supporting accent
  onSecondary: "#FFFFFF",
  accentYellow: "#FFDE59",   // Warm Turmeric Yellow pop
  accentLime: "#C8D888",     // GoServe Lime accent pop
  accentLimeSoft: "#CFD998",
  outline: "#45654E",
  outlineVariant: "#BFCFB4",
  borderSubtle: "rgba(38, 53, 40, 0.08)",
  earthDeep: "#654E3A",
  earthMid: "#966E3A",
  earthLight: "#C17D46",
  veg: "#2E7D32",            // Authentic Indian vegetarian green
  nonveg: "#8E1B1B",         // Indian non-veg crimson brown
  error: "#7A3B20",          // CR-0026 walnut (web b4f22419)
  errorFill: "#7A3B20",      // a fill that warns, white words
  paper: "#FFFFFF",
  zigzag: "#BFCFB4",
  statusPlaced: "#4B5563",
  statusPlacedBg: "#F3F4F6",
  statusAccepted: "#15803D",
  statusAcceptedBg: "#DCFCE7",
  statusCooking: "#854D0E",
  statusCookingBg: "#FEF9C3",
  statusReady: "#15803D",
  statusReadyBg: "#DCFCE7",
  statusOut: "#9A3412",
  statusOutBg: "#FFEDD5",
  statusDelivered: "#14532D",
  statusDeliveredBg: "#DCFCE7",
  statusFailed: "#991B1B",
  statusFailedBg: "#FEE2E2"
};

const themeNight: ColorTokens = {
  background: "#0B1220",
  surface: "#141C2E",
  surfaceRaised: "#1C2740",
  surfaceVariant: "#1E293B",
  sage: "#5E6B88",
  ink: "#E8ECF5",
  textMuted: "#A9B3C9",
  primary: "#9FC2A6",
  onPrimary: "#0B1220",
  secondary: "#A3BD5A",
  onSecondary: "#0B1220",
  accentYellow: "#FFDE59",
  accentLime: "#C8D888",
  accentLimeSoft: "#CFD998",
  outline: "#9FC2A6",
  outlineVariant: "#5E6B88",
  borderSubtle: "rgba(232, 236, 245, 0.12)",
  earthDeep: "#A8865F",
  earthMid: "#C89A5E",
  earthLight: "#D9A06A",
  veg: "#58B35C",
  nonveg: "#FF6B66",
  error: "#E8A98A",          // CR-0026 light walnut
  errorFill: "#7A3B20",
  paper: "#141C2E",
  zigzag: "#4B5F8A",
  statusPlaced: "#9CA3AF",
  statusPlacedBg: "#1F2937",
  statusAccepted: "#4ADE80",
  statusAcceptedBg: "#064E3B",
  statusCooking: "#FDE047",
  statusCookingBg: "#713F12",
  statusReady: "#4ADE80",
  statusReadyBg: "#064E3B",
  statusOut: "#FB923C",
  statusOutBg: "#7C2D12",
  statusDelivered: "#4ADE80",
  statusDeliveredBg: "#064E3B",
  statusFailed: "#F87171",
  statusFailedBg: "#7F1D1D"
};

export const Palette = {
  day: themeDay,
  night: themeNight,
  // Convenient direct day tokens & aliases
  ...themeDay,
  deepGreen: themeDay.primary,
  forestGreen: themeDay.primary,
  cream: themeDay.background,
  parchment: "#FAF8F5",
  backgroundLight: themeDay.background,
  white: "#FFFFFF",
  black: "#000000",
  muted: themeDay.textMuted,
  border: "rgba(38, 53, 40, 0.12)",
  borderMuted: "rgba(38, 53, 40, 0.12)",
  hairline: "rgba(38, 53, 40, 0.12)",
  lime: themeDay.accentLime,
  warmYellow: themeDay.accentYellow,
  vegGreen: themeDay.veg,
  nonVegBrown: themeDay.nonveg,
} as const;

export const Colors = Palette;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  gutter: 16
} as const;

export const Radius = {
  xs: 4,
  s: 6,
  sm: 6,
  m: 12,
  md: 12,
  l: 20,
  lg: 20,
  xl: 28,
  pill: 999,
  full: 999
} as const;

export const Elevation = {
  card: {
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2
  },
  modal: {
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8
  },
  floating: {
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6
  }
} as const;
