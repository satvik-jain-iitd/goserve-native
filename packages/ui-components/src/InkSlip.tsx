// Web's paper slip with the torn top (ui.css 56 to 71, 284 to 287 and 1087 to 1091; ui/index.tsx TornTop), for the Bill
// and the order slip, Day and Night. Numbers measured as a phone draws it (state bill at 62d2cf4): the paper starts 18
// under the head, 20 from the sides; 25 whole teeth, 10 high, sit on its top edge; a 1 px line on the sides and the
// foot, none on top; square corners; the card colour and the small shadow. Inside: 6 at the top, 18 at the sides and
// foot, 12 between parts. The teeth are the slip's own paper, the card colour (web story 2021, PR 2023, dev ab68460; FND-0145).
import React from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Line, Polygon, Polyline } from "react-native-svg";
import { inkType } from "./InkLanding";
import { useInk, type InkTokens } from "./InkTheme";

// color-mix(in srgb, <ink> p%, transparent) is the ink at alpha p.
const inkAlpha = (hex: string, a: number): string => { const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return `rgba(${n[0]}, ${n[1]}, ${n[2]}, ${a})`; };

const TEETH = Array.from({ length: 25 }, (_, i) => `${i * 14},10 ${i * 14 + 7},0`).join(" ") + " 350,10";

export const slipLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    slip: { marginTop: 18, marginHorizontal: size.gutter, backgroundColor: color.card, borderWidth: 1, borderTopWidth: 0, borderColor: color.mdOutlineVariant, boxShadow: [...shadow.elev1] },
    torn: { position: "absolute", left: -1, right: -1, top: -10, height: 10 },
    // the plain slip (ui.css 56 to 58, 937 to 938, 358): no zigzag since story 1163, an 8 high top with a straight hairline;
    // it starts 8 under the part above (web: 16 of margin, the top drawn 8 up into it); inside starts 6 under the top's 8
    flat: { marginTop: 8, borderTopWidth: 1 },
    flatBody: { paddingTop: 13 },
    body: { paddingTop: 6, paddingHorizontal: 18, paddingBottom: 18, gap: 12 },
    // .ui-slip-head: DM Mono 12 / 17.4, muted, one line
    head: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // .ui-slip-lines: DM Mono 14 / 20.3, 8 between rows, 12 between the words and the figure
    lines: { gap: 8 },
    line: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
    lineText: { ...inkType("mono", 400, 14, 20.3), color: color.mdOnSurface },
    // .ui-slip-total: "To pay" Bricolage 800 16, spacing 0.64; the figure DM Mono 500 28 / 40.6; on one baseline
    total: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 },
    totalWord: { ...inkType("display", 800, 16, 23.2), letterSpacing: 0.64, color: color.mdOnSurface },
    totalFigure: { ...inkType("mono", 500, 28, 40.6), color: color.mdOnSurface },
  }) as const;

/** The paper with its torn top. `head` is the small line at its top (for example "Kitchen · 110016"), cut with dots;
 *  `headRight` stands at its right and is never cut (for example "No. 0f0f0f0f"). */
export const InkSlip: React.FC<{ head?: string; headRight?: string; label?: string; flat?: boolean; children?: React.ReactNode; style?: ViewStyle; bodyStyle?: ViewStyle; testID?: string }> = ({ head, headRight, label, flat = false, children, style, bodyStyle, testID }) => {
  const { tokens } = useInk();
  const s = slipLayout(tokens);
  return (
    <View testID={testID} accessibilityLabel={label} style={[s.slip as ViewStyle, flat && (s.flat as ViewStyle), style]}>
      {flat ? null : (
        <View style={s.torn as ViewStyle} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Svg width="100%" height="100%" viewBox="0 0 350 10" preserveAspectRatio="none">
            <Polygon points={`${TEETH} 0,10`} fill={tokens.color.card} />
            <Polyline points={TEETH} fill="none" stroke={tokens.color.mdOutlineVariant} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          </Svg>
        </View>
      )}
      <View style={[s.body as ViewStyle, flat && (s.flatBody as ViewStyle), bodyStyle]}>
        {head || headRight ? (
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
            <Text numberOfLines={1} style={[s.head, { flexShrink: 1 }]}>{head ?? ""}</Text>
            {headRight ? <Text numberOfLines={1} style={[s.head, { flexShrink: 0 }]}>{headRight}</Text> : null}
          </View>
        ) : null}
        {children}
      </View>
    </View>
  );
};

/** Web's .ui-slip-rule: a 1 px dashed line, 3 on and 2 off, as Chrome draws a dashed border. */
export const InkSlipRule: React.FC = () => {
  const { tokens } = useInk();
  return (
    <Svg height={1} width="100%" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Line x1={0} y1={0.5} x2="100%" y2={0.5} stroke={tokens.color.mdOutlineVariant} strokeWidth={1} strokeDasharray="3,2" />
    </Svg>
  );
};

/** A figure that has not come yet (web .ui-pending, ui.css 1115-1118): the text is kept, drawn clear, so the line keeps its
 *  size, and a grey bar sits across its middle: max(8, 0.4em) high, 4 round, the muted ink at `mix` (24% on the slip,
 *  70% on the page under the foot, story 1852). A screen reader hears "Price loading". */
export const pendingBar = (fontSize: number) => Math.max(8, 0.4 * fontSize);
export const InkPending: React.FC<{ text: string; style: TextStyle | TextStyle[]; fontSize: number; mix?: number; testID?: string }> = ({ text, style, fontSize, mix = 0.24, testID }) => {
  const { tokens } = useInk();
  const h = pendingBar(fontSize);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Price loading" testID={testID}>
      <Text style={[...(Array.isArray(style) ? style : [style]), { color: "transparent" }]}>{text}</Text>
      <View style={{ position: "absolute", left: 0, right: 0, top: "50%", height: h, marginTop: -h / 2, borderRadius: 4, backgroundColor: inkAlpha(tokens.color.textMuted, mix) }} />
    </View>
  );
};

/** One row of the slip: the words left, the figure right. `was` is the old figure, struck, one space (8.4, web 8) before it; `gone` strikes the row.
 *  `pending` (a count of spaces) draws the figure as a price on its way. */
export const InkSlipLine: React.FC<{ words: string; figure: string; was?: string; gone?: boolean; pending?: number }> = ({ words, figure, was, gone = false, pending }) => {
  const { tokens } = useInk();
  const s = slipLayout(tokens);
  const off = gone ? { color: tokens.color.textMuted, textDecorationLine: "line-through" as const } : null;
  return (
    <View style={s.line as ViewStyle}>
      <Text style={[s.lineText, { flexShrink: 1 }, off]}>{words}</Text>
      {pending ? <InkPending text={"\u00a0".repeat(pending)} style={s.lineText as TextStyle} fontSize={14} /> : (
      <Text style={[s.lineText, off]}>
        {was ? <Text style={{ color: tokens.color.textMuted, textDecorationLine: "line-through" }}>{was}</Text> : null}
        {was ? " " : ""}{figure}
      </Text>
      )}
    </View>
  );
};
