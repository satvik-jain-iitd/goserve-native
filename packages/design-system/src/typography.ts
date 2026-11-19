export const FontFamilies = {
  display: "BricolageGrotesque_700Bold",
  displayMedium: "BricolageGrotesque_600SemiBold",
  serif: "BricolageGrotesque_700Bold",
  body: "AnekLatin_400Regular",
  bodyMedium: "AnekLatin_500Medium",
  bodyBold: "AnekLatin_700Bold",
  sans: "AnekLatin_400Regular",
  sansMedium: "AnekLatin_500Medium",
  sansBold: "AnekLatin_700Bold",
  sansSemiBold: "BricolageGrotesque_600SemiBold",
  mono: "DMMono_500Medium"
} as const;

export const TypographyScale = {
  hero: {
    fontSize: 32,
    lineHeight: 38,
    fontFamily: FontFamilies.display,
    letterSpacing: -0.5
  },
  displayXl: {
    fontSize: 28,
    lineHeight: 34,
    fontFamily: FontFamilies.display,
    letterSpacing: -0.4
  },
  display: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: FontFamilies.displayMedium,
    letterSpacing: -0.2
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontFamily: FontFamilies.displayMedium
  },
  headline: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: FontFamilies.bodyBold
  },
  bodyLg: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: FontFamilies.body
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FontFamilies.body
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: FontFamilies.bodyMedium
  },
  tiny: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: FontFamilies.bodyMedium
  },
  monoPrice: {
    fontSize: 16,
    lineHeight: 20,
    fontFamily: FontFamilies.mono
  },
  monoTimer: {
    fontSize: 22,
    lineHeight: 26,
    fontFamily: FontFamilies.mono,
    letterSpacing: 0.5
  }
} as const;

export type TextVariant = keyof typeof TypographyScale;

/**
 * Standard Typography styles for React Native components
 */
export const Typography = {
  hero: TypographyScale.hero,
  display: TypographyScale.display,
  title: TypographyScale.title,
  titleMedium: {
    fontSize: 18,
    lineHeight: 24,
    fontFamily: FontFamilies.displayMedium,
  },
  headline: TypographyScale.headline,
  body: TypographyScale.body,
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FontFamilies.bodyMedium,
  },
  bodySmall: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: FontFamilies.body,
  },
  caption: TypographyScale.caption,
  price: TypographyScale.monoPrice,
  timer: TypographyScale.monoTimer,
} as const;
