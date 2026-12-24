// The six code boxes (card P 2.8, CR-0181): web OtpSheet 283 to 290 and look.css 67 to 70 at b91fcdf.
// No typing rule lives here: the screen runs typeCode and hands its focus back as focusAt.
import React, { useEffect, useRef } from "react";
import { TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import { LETTER_CAP } from "./Ask";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

export function codeBoxesLayout(tokens: InkTokens) {
  const { color, size } = tokens;
  const { lineHeight: _none, ...typed } = inkType("mono", 600, 22, 29);
  const row: ViewStyle = { flexDirection: "row", gap: 8 };
  const box: TextStyle = { ...typed, flex: 1, minWidth: 0, height: 56, padding: 0, textAlign: "center", borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, backgroundColor: color.mdBackground, color: color.mdOnBackground };
  return { row, box, cursor: { borderWidth: 2, borderColor: color.mdPrimary } as TextStyle, wrong: { borderWidth: 2, borderColor: color.mdError } as TextStyle };
}

export type CodeBoxesProps = {
  /** Six strings, "" for an empty box. */
  digits: string[];
  /** A key, a paste or the phone's code in box i; the text comes whole. */
  onType: (i: number, text: string) => void;
  /** Delete on the empty box i. */
  onBack: (i: number) => void;
  /** The cursor goes to this box; null leaves it alone. */
  focusAt?: number | null;
  /** Paints the cursor's edge with no cursor (a proof moment). */
  cursorAt?: number;
  wrong?: boolean;
  held?: boolean;
  testID?: string;
};

/** What box i gets. Only box 1 asks the phone for the SMS's code. */
export function codeBoxProps(i: number, { digits, onType, onBack, wrong, held, testID }: CodeBoxesProps): TextInputProps & { "aria-invalid"?: boolean; testID?: string } {
  return {
    value: digits[i],
    onChangeText: (text: string) => onType(i, text),
    onKeyPress: (e) => { if (e.nativeEvent.key === "Backspace" && !digits[i]) onBack(i); },
    editable: !held,
    keyboardType: "number-pad",
    ...(i === 0 ? ({ autoComplete: "sms-otp", textContentType: "oneTimeCode" } as const) : null),
    accessibilityLabel: `Digit ${i + 1}`,
    "aria-invalid": wrong || undefined,
    testID: testID ? `${testID}-${i + 1}` : undefined,
  };
}

export const CodeBoxes: React.FC<CodeBoxesProps> = (props) => {
  const { digits, focusAt, cursorAt, wrong } = props;
  const { tokens } = useInk();
  const s = codeBoxesLayout(tokens);
  const boxes = useRef<(React.ElementRef<typeof TextInput> | null)[]>([]);
  const [focus, setFocus] = React.useState<number | null>(null);
  // Also after a new digit: the same box may be asked for twice in a row (a digit typed again).
  useEffect(() => { if (focusAt != null) boxes.current[focusAt]?.focus(); }, [focusAt, digits.join("|")]);
  return (
    <View style={s.row}>
      {digits.map((_, i) => {
        const own = codeBoxProps(i, props);
        return (
          <TextInput
            key={i}
            ref={(el) => { boxes.current[i] = el; }}
            {...own}
            // web: delete on an empty box also puts the cursor in the box before it
            onKeyPress={(e) => { own.onKeyPress!(e); if (e.nativeEvent.key === "Backspace" && !digits[i]) boxes.current[i - 1]?.focus(); }}
            autoFocus={focusAt === i}
            onFocus={() => setFocus(i)}
            onBlur={() => setFocus((at) => (at === i ? null : at))}
            maxFontSizeMultiplier={LETTER_CAP}
            style={[s.box, (focus ?? cursorAt) === i ? s.cursor : null, wrong ? s.wrong : null]}
          />
        );
      })}
    </View>
  );
};
