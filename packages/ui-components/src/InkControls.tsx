// Web's switch (.ui-switch, ui.css 138 to 142 and 684 to 686), its tab bar (.ui-tabs, 124 to 128) and its quantity stepper
// (.ui-step, 38 to 43), for every app, Day and Night. Numbers are web's, measured as a phone draws them (state menu at 62d2cf4).
import React from "react";
import { Pressable, Text, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";
import { InkIcon, type InkIconName } from "./InkIcons";

export const controlsLayout = ({ theme, color, size }: InkTokens) =>
  ({
    // the switch: 52 x 32 (small 44 x 24), a pill; off: the off colour with a 1 px edge inside; on: the action colour
    track: { width: 52, height: 32, borderRadius: 16, backgroundColor: color.switchOff, borderWidth: 1, borderColor: color.switchEdge },
    trackSmall: { width: 44, height: 24, borderRadius: 12 },
    trackOn: { backgroundColor: color.mdPrimary, borderColor: color.mdPrimary },
    knob: { position: "absolute", top: 2, left: 2, width: 24, height: 24, borderRadius: 12, backgroundColor: color.switchKnob, boxShadow: [{ offsetX: 0, offsetY: 1, blurRadius: 3, color: "rgba(38, 53, 40, 0.35)" }] },
    knobSmall: { top: 1, left: 1, width: 18, height: 18, borderRadius: 9 },
    // the tab bar: a 1 px line above, the surface; 8 at the sides and the foot; each tab 56 high, icon 24, 2, the word 13 / 18.85
    tabs: { flexDirection: "row", paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, backgroundColor: color.mdSurface },
    tab: { flex: 1, minHeight: size.tapBig, alignItems: "center", justifyContent: "center", gap: 2, borderRadius: size.radiusS },
    tabText: { ...inkType("body", 500, 13, 18.85), color: color.textMuted },
    // .ui-tab-badge: 6 from the tab's top, its right edge 22 right of the middle; 18 wide at least and 5 inside (28), a
    // pill in the action colour; DM Mono 11 / 18
    tabBadge: { position: "absolute", top: 6, right: "50%", marginRight: -22, minWidth: 28, height: 18, paddingHorizontal: 5, borderRadius: 9, backgroundColor: color.mdPrimary, alignItems: "center", justifyContent: "center" },
    tabBadgeText: { ...inkType("mono", 600, 11, 18), color: color.mdOnPrimary },
    tabTextOn: { ...inkType("body", 600, 13, 18.85), color: color.mdPrimary },
    // the stepper: 44 high, a 1 px outline line, corners 6, the surface; 44 wide signs in the action colour (18), the number
    // DM Mono 500 in a 28 box, hairlines between
    step: { flexDirection: "row", alignItems: "stretch", height: size.tap, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, backgroundColor: color.mdSurface, overflow: "hidden" },
    stepSign: { width: 44, alignItems: "center", justifyContent: "center" },
    stepSignText: { ...inkType("body", 400, 18, 22), color: color.mdPrimary },
    stepCount: { minWidth: 28, alignItems: "center", justifyContent: "center" },
    stepCountText: { ...inkType("mono", 500, 16, 23.2), color: color.mdOnSurface },
    // .ui-btn (not big): 44 high, 20 at the sides, corners 6; Anek Latin 600 at 16
    btn: { minHeight: size.tap, minWidth: size.tap, paddingHorizontal: size.space5, borderRadius: size.radiusS, backgroundColor: color.mdPrimary, alignItems: "center", justifyContent: "center" },
    btnText: { ...inkType("body", 600, 16, 23.2), color: color.mdOnPrimary },
    // .ui-btn.ghost: no fill, a 1 px outline, the words in the action colour
    btnGhost: { backgroundColor: "transparent", borderWidth: 1, borderColor: color.mdOutline },
    btnGhostText: { color: color.mdPrimary },
    // .ui-btn.small: 44 high, 14 inside, 14 / 600
    btnSmall: { paddingHorizontal: 14 },
    btnSmallText: { ...inkType("body", 600, 14, 20.3) },
    // .ui-btn:disabled: the disabled fill and words, no line (ui.css 948)
    // web story 2031 (d7bd130): at Night the disabled fill is the raised navy, the same as a sheet, so a 1 px inner ring in the
    // muted words' colour shows the box (above 3:1); the size does not change. Day is as before.
    btnOff: { backgroundColor: color.disabledBg, borderWidth: theme === "night" ? 1 : 0, borderColor: color.textMuted },
    btnOffText: { color: color.disabledText },
  }) as const;

/** Web's .ui-switch. Off (`disabled`) it looks the same and does nothing, as web's (no rule of its own). */
export const InkSwitch: React.FC<{ value: boolean; onValueChange: (v: boolean) => void; small?: boolean; disabled?: boolean; label: string; testID?: string }> = ({ value, onValueChange, small, disabled = false, label, testID }) => {
  const { tokens } = useInk();
  const s = controlsLayout(tokens);
  return (
    <Pressable testID={testID} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }} disabled={disabled} hitSlop={10} onPress={() => onValueChange(!value)}
      style={[s.track as ViewStyle, small && (s.trackSmall as ViewStyle), value && (s.trackOn as ViewStyle)]}>
      <View style={[s.knob as ViewStyle, small && (s.knobSmall as ViewStyle), { transform: [{ translateX: value ? 20 : 0 }] }]} />
    </Pressable>
  );
};

export type InkTab<K extends string> = { key: K; label: string; icon: InkIconName; badge?: number };
export function InkTabs<K extends string>({ tabs, current, onPick }: { tabs: InkTab<K>[]; current: K; onPick: (k: K) => void }) {
  const { tokens } = useInk();
  const s = controlsLayout(tokens);
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" accessibilityLabel="Main" style={[s.tabs as ViewStyle, { paddingBottom: Math.max(8, insets.bottom) }]}>
      {tabs.map((t) => {
        const on = t.key === current;
        return (
          <Pressable key={t.key} testID={`tab-${t.key}`} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }} onPress={() => onPick(t.key)} style={s.tab as ViewStyle}>
            <InkIcon name={t.icon} size={24} stroke={on ? 2.5 : 2} color={on ? tokens.color.mdPrimary : tokens.color.textMuted} />
            <Text style={on ? s.tabTextOn : s.tabText}>{t.label}</Text>
            {t.badge ? <View style={s.tabBadge as ViewStyle} accessibilityLabel={`${t.badge} new`} testID={`tab-${t.key}-badge`}><Text style={s.tabBadgeText}>{t.badge}</Text></View> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Web's small Add button (.ui-btn): filled, 44 high. */
export const InkSmallButton: React.FC<{ label: string; onPress: () => void; ghost?: boolean; small?: boolean; disabled?: boolean; accessibilityLabel?: string; testID?: string }> = ({ label, onPress, ghost = false, small = false, disabled = false, accessibilityLabel, testID }) => {
  const { tokens } = useInk();
  const s = controlsLayout(tokens);
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.btn as ViewStyle, ghost && (s.btnGhost as ViewStyle), small && (s.btnSmall as ViewStyle), disabled && (s.btnOff as ViewStyle), pressed && !disabled && { transform: [{ scale: 0.97 }] }]}>
      <Text style={[s.btnText, ghost && s.btnGhostText, small && s.btnSmallText, disabled && s.btnOffText]}>{label}</Text>
    </Pressable>
  );
};
