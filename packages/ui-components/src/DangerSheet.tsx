// Web's danger sheet (ui/index.tsx DangerSheet and ui.css 573 to 590, 604 to 606, 629; story #955), measured as a phone draws it
// (states remove-kitchen, edit-kitchen, clear-everything at 62d2cf4). One frame for every sheet of this shape: the title and a
// muted mono line, a round 44 close, then the body; 20 inside at the top and sides, 28 under (the gesture bar added on
// Android, the home bar's room on an iPhone); 16 corners on top; the card colour. A permanent delete asks for a typed word,
// and the red button wakes only when the word matches. Red on the left, the safe answer on the right, equal halves.
import React from "react";
import { Modal, Platform, Pressable, Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkButton, inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";
import { InkScrim } from "./InkGlass";
import { InkIcon } from "./InkIcons";

export const dangerLayout = ({ color, size }: InkTokens) =>
  ({
    back: { flex: 1, justifyContent: "flex-end" },
    sheet: { maxHeight: "92%", paddingTop: 20, paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: color.card },
    head: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
    title: { ...inkType("display", 800, 24, 26.4), letterSpacing: -0.24, color: color.mdOnSurface },
    kicker: { marginTop: 4, ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    close: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: color.mdOutline, alignItems: "center", justifyContent: "center" },
    sentence: { marginTop: 12, marginBottom: 4, ...inkType("body", 400, 15, 21.75), color: color.mdOnSurface },
    fact: { flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    factKey: { width: 88, paddingTop: 2, ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    factVal: { flex: 1, ...inkType("body", 400, 14, 20.3), color: color.mdOnSurface },
    // .ui-danger-label: 16 above, 6 under, 14; the word in DM Mono 600
    label: { marginTop: 16, marginBottom: 6, ...inkType("body", 400, 14, 20.3), color: color.mdOnSurface },
    labelWord: { ...inkType("mono", 600, 14, 20.3) },
    // .ui-danger-input: 48 high, 12 inside, a 1 px outline, 8 corners, the field paper; DM Mono 18, spacing 1.8
    wordInput: { height: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: color.mdOutline, borderRadius: 8, backgroundColor: color.mdSurface, ...inkType("mono", 400, 18, 26.1), letterSpacing: 1.8, color: color.mdOnSurface },
    // .ui-sheet-input: the same box with the body face; mono-input: DM Mono 18
    input: { height: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: color.mdOutline, borderRadius: 8, backgroundColor: color.mdSurface, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    inputMono: { ...inkType("mono", 400, 18, 26.1) },
    inputOn: { borderWidth: 2, borderColor: color.mdPrimary, paddingHorizontal: 11 },   // rule 15: a tapped field turns its own border
    // .ui-sheet-text: 10 and 12 inside, 6 corners; an inline box keeps 6 under it (its baseline gap)
    text: { paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: color.mdOutline, borderRadius: 6, backgroundColor: color.mdSurface, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface, textAlignVertical: "top", marginBottom: 6 },
    two: { flexDirection: "row", gap: 12 },
    twoPart: { flex: 1, minWidth: 0 },
    // .ui-danger-acts: 16 above the pair; halves 12 apart
    acts: { flexDirection: "row", gap: 12, paddingTop: 16 },
    half: { flex: 1, paddingHorizontal: 12 },
    // .ui-sheet-acts: 20 above
    sheetActs: { paddingTop: 20, gap: 8 },
    after: { marginTop: 12, textAlign: "center", ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    error: { paddingVertical: 8, ...inkType("body", 600, 14, 20.3), color: color.mdError },
  }) as const;

/** The frame: a dimmed page, the sheet from the foot with web's head. */
export const InkDangerSheet: React.FC<{ title: string; kicker?: string; label?: string; onClose: () => void; children: React.ReactNode; testID?: string }> = ({ title, kicker, label, onClose, children, testID }) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const s = dangerLayout(tokens);
  const foot = Platform.OS === "ios" ? Math.max(28, insets.bottom) : 28 + insets.bottom;
  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Pressable style={s.back as ViewStyle} onPress={onClose}>
        <InkScrim />
        <Pressable testID={testID} style={[s.sheet as ViewStyle, { paddingBottom: foot }]} onPress={() => {}} accessibilityViewIsModal accessibilityLabel={label ?? title}>
          <View style={s.head as ViewStyle}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.title as TextStyle} accessibilityRole="header">{title}</Text>
              {kicker ? <Text style={s.kicker as TextStyle}>{kicker}</Text> : null}
            </View>
            <Pressable style={s.close as ViewStyle} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" testID={testID ? `${testID}-close` : undefined}>
              <InkIcon name="close" size={22} color={tokens.color.mdPrimary} />
            </Pressable>
          </View>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

/** A labelled field in this sheet (.ui-danger-label over .ui-sheet-input). */
export const InkSheetField: React.FC<TextInputProps & { label: string; mono?: boolean; rows?: number }> = ({ label, mono = false, rows, style, onFocus, onBlur, ...rest }) => {
  const { tokens } = useInk();
  const s = dangerLayout(tokens);
  const [on, setOn] = React.useState(false);
  return (
    <View>
      <Text style={s.label as TextStyle}>{label}</Text>
      <TextInput {...rest} accessibilityLabel={rest.accessibilityLabel ?? label} multiline={!!rows} numberOfLines={rows}
        onFocus={(e) => { setOn(true); onFocus?.(e); }} onBlur={(e) => { setOn(false); onBlur?.(e); }}
        placeholderTextColor={tokens.color.textMuted}
        style={[rows ? (s.text as TextStyle) : (s.input as TextStyle), mono && (s.inputMono as TextStyle), rows ? { minHeight: 20 + 2 + 23.2 * rows } : null, on && (rows ? { borderWidth: 2, borderColor: tokens.color.mdPrimary, paddingVertical: 9, paddingHorizontal: 11 } : (s.inputOn as TextStyle)), style]} />
    </View>
  );
};

export interface DangerSheetProps {
  title: string;
  kicker?: string;
  sentence: string;
  facts: [string, string][];
  word: string;
  value: string;
  onValue: (v: string) => void;
  confirmLabel: string;
  leaveLabel: string;
  busy?: boolean;
  error?: string | null;
  after?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export const DangerSheet: React.FC<DangerSheetProps> = (p) => {
  const { tokens } = useInk();
  const s = dangerLayout(tokens);
  const asleep = p.value !== p.word || !!p.busy;
  return (
    <InkDangerSheet title={p.title} kicker={p.kicker} onClose={p.onClose} testID="danger-sheet">
      <Text style={s.sentence as TextStyle}>{p.sentence}</Text>
      {p.facts.map(([label, text]) => (
        <View key={label} style={s.fact as ViewStyle}><Text style={s.factKey as TextStyle}>{label}</Text><Text style={s.factVal as TextStyle}>{text}</Text></View>
      ))}
      <Text style={s.label as TextStyle}>Type <Text style={s.labelWord as TextStyle}>{p.word}</Text> to go on</Text>
      <TextInput style={s.wordInput as TextStyle} value={p.value} onChangeText={p.onValue} placeholder={p.word} placeholderTextColor={tokens.color.textMuted}
        autoCapitalize="characters" autoCorrect={false} accessibilityLabel={`Type ${p.word} to go on`} testID="danger-word" />
      {p.error ? <Text style={s.error as TextStyle} accessibilityRole="alert">{p.error}</Text> : null}
      <View style={s.acts as ViewStyle}>
        <InkButton variant="danger" offOpacity={0.4} label={p.confirmLabel} disabled={asleep} onPress={p.onConfirm} style={s.half} testID="danger-confirm" />
        <InkButton variant="ghost" label={p.leaveLabel} onPress={p.onClose} style={s.half} testID="danger-leave" />
      </View>
      {p.after ? <Text style={s.after as TextStyle}>{p.after}</Text> : null}
    </InkDangerSheet>
  );
};
