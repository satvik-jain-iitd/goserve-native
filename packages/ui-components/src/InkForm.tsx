// Web's form parts (ui.css .ui-form, .ui-field, .ui-eg, .ui-pay, .ui-phone-row, .ui-pinmap-change; 225 to 233, 288 to 292,
// 488 to 493, 790, 905 to 916 and 992 to 995), for every app, Day and Night, measured as a phone draws them (state bill
// at 62d2cf4): 16 between fields, 4 between a label and its box; a box is 45.2 high (10 and 12 inside, a 1 px line,
// corners 6, the surface colour); the line and the example words are the muted ink mixed 65 to 35 into the surface.
import React from "react";
import { Pressable, Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

/** color-mix(in srgb, a p%, b): what web's CSS does, for two #rrggbb colours. */
export function mixColor(a: string, b: string, p: number): string {
  const n = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [n(a), n(b)];
  return "#" + x.map((v, i) => Math.round(v * p + y[i] * (1 - p)).toString(16).padStart(2, "0")).join("");
}

/** Chrome's own radio at 20 with accent-color: a 1.25 ring, a 12 dot; a light accent gets a dark fill (#3b3b3b). */
export function radioLook(accent: string, on: boolean) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16) / 255);
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5;
  return on ? { ring: accent, fill: light ? "#3b3b3b" : "#ffffff", dot: accent } : { ring: "#767676", fill: "#ffffff", dot: null };
}

export const formLayout = ({ color, size, shadow }: InkTokens) => {
  const eg = mixColor(color.textMuted, color.mdSurface, 0.65);
  return {
    eg,
    form: { paddingTop: 16, paddingHorizontal: size.gutter, paddingBottom: 24, gap: 16 },
    field: { gap: 4 },
    label: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    box: { minHeight: 44, height: 45.2, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: eg, borderRadius: size.radiusS, backgroundColor: color.mdSurface, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    monoBox: { ...inkType("mono", 400, 16, 23.2) },
    // a textarea of two rows: 2 x 23.2 + 20 + 2
    area: { height: 68.4, textAlignVertical: "top" },
    count: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    error: { ...inkType("body", 600, 14, 20.3), color: color.mdError },
    // .ui-phone-row: words left (a 12 / 17.4 mono line, 2, the words 16 / 23.2), the 39.2 Change right
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    rowWords: { flex: 1, minWidth: 0, gap: 2 },
    rowSmall: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    rowText: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    change: { padding: 8 },
    changeText: { ...inkType("body", 600, 16, 23.2), color: color.mdPrimary },
    // .ui-pay: the legend 8 above the rows; rows 8 apart, 49 high: a 1 px line, corners 6, the card and its small shadow,
    // 12 inside; the radio keeps Chrome's margins (3 above, 5 before, 3 after) and the 44 box web's form gives it
    legend: { marginBottom: 8, ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    pay: { gap: 8 },
    payRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46, paddingHorizontal: 12, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.card, boxShadow: [...shadow.elev1] },
    // (web: min-height 44 inside, content-box, so 46 with the lines)
    // the radio: 20 wide with the browser's 3 above, 5 left, 3 right; in a form (.ui-form input) it is 44 high, so the row is 49; elsewhere 20, so 46
    radioBox: { width: 20, height: 20, marginTop: 3, marginLeft: 5, marginRight: 3, alignItems: "center", justifyContent: "center" },
    radioBoxForm: { height: 44 },
    payText: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    paySub: { ...inkType("body", 400, 13, 18.85), color: color.textMuted },
  } as const;
};

/** A label over its box (web's .ui-field). */
export const InkField: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => {
  const { tokens } = useInk();
  const s = formLayout(tokens);
  return <View style={s.field as ViewStyle}><Text style={s.label}>{label}</Text>{children}</View>;
};

/** A box to type in; `mono` for a number, `rows={2}` for a note; `inputRef` reaches the box (to focus it). */
export type InkInputProps = TextInputProps & { mono?: boolean; rows?: number; plain?: boolean; inputRef?: React.Ref<React.ElementRef<typeof TextInput>> };
/** `plain`: a form field's own line (.ui-form input: outline-variant); without it, the example field's lighter line (.ui-eg). */
export const InkInput: React.FC<InkInputProps> = ({ mono = false, rows, plain = false, style, inputRef, ...rest }) => {
  const { tokens } = useInk();
  const s = formLayout(tokens);
  return (
    <TextInput ref={inputRef} placeholderTextColor={s.eg} multiline={!!rows} {...rest}
      style={[s.box as TextStyle, plain && { borderColor: tokens.color.mdOutlineVariant }, mono && s.monoBox, rows ? (s.area as TextStyle) : null, style]} />
  );
};

/** A row of words with a Change link (web's .ui-phone-row with .ui-pinmap-change). */
export const InkChangeRow: React.FC<{ small: string; words: string; mono?: boolean; onChange: () => void; changeLabel?: string; label?: string; testID?: string }> = ({ small, words, mono = false, onChange, changeLabel, label, testID }) => {
  const { tokens } = useInk();
  const s = formLayout(tokens);
  return (
    <View style={s.row as ViewStyle} accessibilityLabel={label} testID={testID}>
      <View style={s.rowWords as ViewStyle}>
        <Text style={s.rowSmall}>{small}</Text>
        <Text style={[s.rowText, mono && inkType("mono", 400, 16, 23.2)]}>{words}</Text>
      </View>
      <Pressable onPress={onChange} accessibilityRole="button" accessibilityLabel={changeLabel ?? "Change"} style={s.change} testID={testID ? `${testID}-change` : undefined}>
        <Text style={s.changeText}>Change</Text>
      </Pressable>
    </View>
  );
};

/** Chrome's radio, drawn: the ring, the fill and the dot. */
export const InkRadio: React.FC<{ on: boolean }> = ({ on }) => {
  const { tokens } = useInk();
  const look = radioLook(tokens.color.mdPrimary, on);
  return (
    <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.25, borderColor: look.ring, backgroundColor: look.fill, alignItems: "center", justifyContent: "center" }}>
      {look.dot ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: look.dot }} /> : null}
    </View>
  );
};

/** One way to pay (web's .ui-pay-row): the radio, the words, and a small line under them. */
export const InkPayRow: React.FC<{ label: string; sub?: string | null; on: boolean; onPick: () => void; inForm?: boolean; testID?: string }> = ({ label, sub, on, onPick, inForm = false, testID }) => {
  const { tokens } = useInk();
  const s = formLayout(tokens);
  return (
    <Pressable onPress={onPick} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} style={s.payRow as ViewStyle} testID={testID}>
      <View style={[s.radioBox as ViewStyle, inForm && (s.radioBoxForm as ViewStyle)]}><InkRadio on={on} /></View>
      <View style={{ flex: 1 }}>
        <Text style={s.payText}>{label}</Text>
        {sub ? <Text style={s.paySub}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
};

/** Web's .ui-code-boxes (ui.css 1148 to 1164): 56 high, 8 apart, centred; each as wide as six fit the sheet (56 at most:
 *  web works it out from the screen width; here each box takes an equal share of the row, which is the same width);
 *  6 corners, a 1 px line, the field paper; the box that takes the next digit has a 2 px brand line while typing (rule 15);
 *  a wrong code turns every line red. */
export const codeBoxLayout = ({ color }: InkTokens) => {
  return {
    row: { flexDirection: "row", justifyContent: "center", gap: 8 },
    box: { flexGrow: 1, flexShrink: 1, flexBasis: 0, maxWidth: 56, height: 56, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 6, backgroundColor: color.mdSurface, alignItems: "center", justifyContent: "center" },
    boxOn: { borderWidth: 2, borderColor: color.mdPrimary },
    boxBad: { borderColor: color.mdError },
    digit: { ...inkType("body", 400, 20, 29), color: color.mdOnSurface },
    hidden: { position: "absolute", opacity: 0, width: 1, height: 1 },
  } as const;
};

/** The hand-over code boxes. One hidden field takes the digits (so a phone's code autofill and pasting work); the boxes
 *  draw them. No button: the code goes out by itself on the last digit. A new resetKey empties the boxes. */
export const InkCodeBoxes: React.FC<{ length?: number; resetKey?: number; disabled?: boolean; invalid?: boolean; onFull: (code: string) => void; label?: string; testID?: string }> = ({ length = 6, resetKey = 0, disabled = false, invalid = false, onFull, label = "Code", testID }) => {
  const { tokens } = useInk();
  const s = codeBoxLayout(tokens);
  const [code, setCode] = React.useState("");
  const [focused, setFocused] = React.useState(!disabled);   // the field takes focus when it opens, as web's first box does
  const input = React.useRef<React.ElementRef<typeof TextInput>>(null);
  React.useEffect(() => { setCode(""); if (!disabled) input.current?.focus(); }, [resetKey, length]);
  return (
    <Pressable testID={testID} onPress={() => input.current?.focus()} disabled={disabled} accessible={false}>
      <View style={s.row as ViewStyle}>
        {Array.from({ length }, (_, i) => (
          <View key={i} style={[s.box as ViewStyle, focused && !disabled && Math.min(code.length, length - 1) === i && (s.boxOn as ViewStyle), invalid && (s.boxBad as ViewStyle)]}>
            <Text style={s.digit as TextStyle}>{code[i] ?? ""}</Text>
          </View>
        ))}
      </View>
      <TextInput ref={input} value={code} editable={!disabled} autoFocus={!disabled} keyboardType="number-pad" maxLength={length}
        textContentType="oneTimeCode" autoComplete="one-time-code" style={s.hidden as TextStyle} accessibilityLabel={label}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onChangeText={(t) => { const c = t.replace(/\D/g, "").slice(0, length); setCode(c); if (c.length === length) onFull(c); }} />
    </Pressable>
  );
};
