// Web's page header (.ui-head, ui.css 149 to 156) and its parts, for every app: Back, the title, a quiet line on the right.
// Also the search box (.ui-search-box, 677 to 679) and the small tag (.ui-tag, 130 to 135). Numbers are web's, measured as a
// phone draws them (state deliver-to at 62d2cf4).
import React, { useState } from "react";
import { Platform, Pressable, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";
import { InkIcon } from "./InkIcons";

export const headLayout = ({ color, size }: InkTokens) =>
  ({
    // 0, 0, 412 x 69: 12 at the top (or the status bar), the 44 Back, 12 under, a 1 px line; 20 at the sides; 8 between parts
    head: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: size.gutter, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant, backgroundColor: color.mdBackground },
    back: { width: size.tap, height: size.tap, borderRadius: size.tap / 2, alignItems: "center", justifyContent: "center" },
    // h1: Bricolage 800 at 24 / 24, spacing -0.48, the action colour (app.css h1)
    title: { flex: 1, ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdPrimary },
    meta: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // .ui-head-under: from the title's left (20 + 44 + 8) to 20 from the right, 4 above the head's foot; 13 / 16, muted
    under: { position: "absolute", left: size.gutter + size.tap + 8, right: size.gutter, bottom: 4, ...inkType("body", 400, 13, 16), color: color.textMuted },
    // .ui-search-box: 48 high, 14 inside, 10 between the icon and the words; a 1 px line in the outline colour, 2 px in the
    // action colour while typing (the padding loses that pixel); corners 6; the surface
    search: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, backgroundColor: color.mdSurface },
    searchOn: { borderWidth: 2, borderColor: color.mdPrimary, paddingHorizontal: 13 },
    searchInput: { flex: 1, minWidth: 0, padding: 0, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    // .ui-tag: Bricolage 800 at 12 / 15.6 (11 / 14.3 in a row), spacing 0.06 em, 3 and 8 inside; ready: lime with ink
    tag: { alignSelf: "flex-start", paddingVertical: 3, paddingHorizontal: 8, backgroundColor: color.statusReady },
    tagText: { ...inkType("display", 800, 11, 14.3), letterSpacing: 0.66, color: color.mdOnTertiary },
    tagOutline: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: color.textMuted, paddingVertical: 1.5, paddingHorizontal: 6.5 },
    tagOutlineText: { color: color.textMuted },
  }) as const;

/** The room above a page's head. Web: max(the top safe area, 12). Chrome on Android starts the page under the status bar,
 *  so there the 12 sits below the bar; an iPhone (viewport-fit=cover) gives the notch's room, or 12 if that is less. */
export function pageTop(os: string, topInset: number, least = 12): number {
  return os === "ios" ? Math.max(least, topInset) : topInset + least;
}

/** `chevron`: web's BackChevron (the Bill, the order pages) in place of the arrow (Serving at). */
export const InkHead: React.FC<{ title: string; meta?: string; right?: React.ReactNode; under?: string | null; onBack?: () => void; backLabel?: string; chevron?: boolean; testID?: string }> = ({ title, meta, right, under, onBack, backLabel = "Back", chevron = false, testID }) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const s = headLayout(tokens);
  return (
    <View testID={testID} style={[s.head as ViewStyle, { paddingTop: pageTop(Platform.OS, insets.top) }]}>
      {onBack ? (
        <Pressable testID={testID ? `${testID}-back` : undefined} accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} style={s.back as ViewStyle}>
          <InkIcon name={chevron ? "chevronBack" : "back"} size={22} color={tokens.color.mdPrimary} />
        </Pressable>
      ) : <View style={s.back as ViewStyle} />}
      <Text accessibilityRole="header" numberOfLines={1} style={s.title}>{title}</Text>
      {meta ? <Text style={s.meta}>{meta}</Text> : null}
      {right}
      {/* web's .ui-head-under: one line under the title, 4 above the head's line, from the title's left edge */}
      {under ? <Text accessibilityLiveRegion="polite" numberOfLines={1} style={s.under as TextStyle}>{under}</Text> : null}
    </View>
  );
};

export const InkSearchBox: React.FC<Omit<TextInputProps, "style"> & { value: string; onChangeText: (t: string) => void; placeholder: string; onClear?: () => void; style?: StyleProp<ViewStyle> }> = ({ value, onChangeText, placeholder, onClear, style, ...rest }) => {
  const { tokens } = useInk();
  const s = headLayout(tokens);
  const [on, setOn] = useState(false);
  return (
    <View style={[s.search as ViewStyle, on && (s.searchOn as ViewStyle), style]}>
      <InkIcon name="search" size={20} color={tokens.color.textMuted} />
      <TextInput
        {...rest}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={tokens.color.textMuted}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        onFocus={(e) => { setOn(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setOn(false); rest.onBlur?.(e); }}
        style={s.searchInput}
      />
      {value !== "" && onClear ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear" hitSlop={10} onPress={onClear}>
          <InkIcon name="close" size={18} color={tokens.color.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
};

export const InkTag: React.FC<{ label: string; kind?: "ready" | "outline" }> = ({ label, kind = "ready" }) => {
  const { tokens } = useInk();
  const s = headLayout(tokens);
  return (
    <View style={[s.tag as ViewStyle, kind === "outline" && (s.tagOutline as ViewStyle)]}>
      <Text numberOfLines={1} style={[s.tagText, kind === "outline" && s.tagOutlineText]}>{label}</Text>
    </View>
  );
};
