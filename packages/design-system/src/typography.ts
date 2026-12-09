// Foundation F1 (docs/parity): every name here is a real font file in ../assets/fonts, made from web's own fonts by
// docs/parity/scripts/fonts.py. Before, these names pointed at files no app loaded, so every text fell back to the phone's font.
// Web has no Bricolage 700: its headings are 800, so `display` is the 800 file. Web holds Anek Latin at 600, so "bold" is 600.
// The display font is drawn differently at each size; these older roles carry one size each (24 and 18). A rebuilt screen
// asks `inkFont(kind, weight, size)` from ./inkFonts instead and gets the exact file.
export const FontFamilies = {
  display: "BricolageGrotesque_800ExtraBold_24",
  displayMedium: "BricolageGrotesque_600SemiBold_18",
  serif: "BricolageGrotesque_800ExtraBold_24",
  body: "AnekLatin_400Regular",
  bodyMedium: "AnekLatin_500Medium",
  bodyBold: "AnekLatin_600SemiBold",
  sans: "AnekLatin_400Regular",
  sansMedium: "AnekLatin_500Medium",
  sansBold: "AnekLatin_600SemiBold",
  sansSemiBold: "BricolageGrotesque_600SemiBold_18",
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
