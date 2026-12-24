// The mobile field with "+91" and the plain field (card P 2.6, CR-0065, CR-0095): web OtpSheet 222 to 228 and
// look.css 56 to 71 at b91fcdf. The note and Show come with P-16.
import React, { useId, useState } from "react";
import { Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import { LETTER_CAP } from "./Ask";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

export function fieldLayout(tokens: InkTokens) {
  const { color, size, theme } = tokens;
  const night = theme === "night";
  const { lineHeight: _none, ...typed } = inkType("mono", 400, 18, 18);   // no line height: Android sits the words low
  const label: TextStyle = { ...inkType("mono", 400, 12, 17.4), color: color.textMuted, marginBottom: 6 };
  // Night's frame and input have two grounds (look.css 68).
  const frame: ViewStyle = { height: 48, justifyContent: "center", borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, backgroundColor: night ? color.mdSurface : color.mdBackground };
  const input: TextStyle = { ...typed, height: 44, paddingVertical: 0, borderWidth: 0, borderRadius: size.radiusS, backgroundColor: color.mdBackground, color: color.mdOnBackground };
  const cell: ViewStyle = { position: "absolute", left: 0, top: 10, bottom: 10, width: 51, alignItems: "center", justifyContent: "center", borderRightWidth: 1, borderColor: color.mdOutline };
  const nine: TextStyle = { ...inkType("mono", 400, 16, 23.2), color: color.textMuted };
  return { label, frame, typing: { borderWidth: 2, borderColor: color.mdPrimary } as ViewStyle, input, wrong: { borderWidth: 2, borderColor: color.mdError } as TextStyle, cell, nine };
}

/**
 * The frame's, the input's and the "+91" cell's look in one state. Wrong has one walnut edge of 2 and the cursor adds no
 * second one (web look.css 71). Edges and side room add up to the same in every state, and the cell steps back by the
 * frame's extra edge (web 2a02ee9 look.css 69 to 71), so nothing moves.
 */
export function fieldBoxes(tokens: InkTokens, { plus91, typing, wrong }: { plus91?: boolean; typing?: boolean; wrong?: boolean }) {
  const s = fieldLayout(tokens);
  const thick = typing && !wrong;
  const edges = (thick ? 2 : 1) + (wrong ? 2 : 0);
  return {
    frame: [s.frame, thick ? s.typing : null],
    input: [s.input, wrong ? s.wrong : null, { paddingLeft: (plus91 ? 65 : 13) - edges, paddingRight: 13 - edges }],
    cell: [s.cell, thick ? { left: -1, top: 9, bottom: 9 } : null],
  };
}

export type FieldProps = TextInputProps & {
  label: string;
  /** The fixed "+91": it is never part of the value. */
  plus91?: boolean;
  wrong?: boolean;
  /** The page works: no typing, the words stay at full strength. */
  held?: boolean;
  onSubmit?: () => void;
  /** The input's name for the screen reader, when the label is not enough. */
  say?: string;
};

/** What the input gets; the phone's own props are passed on. */
export function fieldInputProps({ plus91, held, onSubmit, say, ...rest }: Omit<FieldProps, "label" | "wrong">): TextInputProps {
  return {
    ...(plus91 ? ({ keyboardType: "number-pad", autoComplete: "tel-national" } as const) : null),
    ...rest,
    editable: held ? false : rest.editable,
    ...(onSubmit ? { onSubmitEditing: onSubmit, returnKeyType: "go" as const } : null),
    ...(say ? { accessibilityLabel: say } : null),
  };
}

export const Field: React.FC<FieldProps> = ({ label, wrong, style, onFocus, onBlur, ...props }) => {
  const { tokens } = useInk();
  const id = useId();
  const [typing, setTyping] = useState(false);
  const s = fieldLayout(tokens);
  const box = fieldBoxes(tokens, { plus91: props.plus91, typing, wrong });
  return (
    <View>
      <Text nativeID={id} style={s.label} maxFontSizeMultiplier={LETTER_CAP}>{label}</Text>
      <View style={box.frame}>
        <TextInput
          {...fieldInputProps(props)}
          accessibilityLabelledBy={id}
          placeholderTextColor={tokens.color.textMuted}
          maxFontSizeMultiplier={LETTER_CAP}
          onFocus={(e) => { setTyping(true); onFocus?.(e); }}
          onBlur={(e) => { setTyping(false); onBlur?.(e); }}
          style={[box.input, style]}
        />
        {props.plus91 ? (
          <View style={box.cell} pointerEvents="none"><Text style={s.nine} maxFontSizeMultiplier={LETTER_CAP}>+91</Text></View>
        ) : null}
      </View>
    </View>
  );
};
