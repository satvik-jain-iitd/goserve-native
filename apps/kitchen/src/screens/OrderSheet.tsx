// The kitchen's order sheet: port of web origin/main:app/src/screens/OrderSheet.tsx (boards K3, KO1), parity pass 1
// (states order-sheet and order-decline at 62d2cf4, measured as a phone draws them).
// Step 1: the number, the time, the dishes (no prices, no address: only what the cook needs), Decline left, Accept last.
// Step 2: why not, in the customer's own words (20 characters at least), red Decline left, Back last.
import React, { useState } from "react";
import { Modal, Platform, Pressable, Text, TextInput, View, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkButton, NoteBand, InkSlipRule, inkType, mixColor, useInk, type InkTokens } from "@goserve/ui-components";
import { InkScrim } from "@goserve/ui-components";
import { Order } from "@goserve/domain-models";
import { hhmm } from "@goserve/shared-utils";
import type { StopCode } from "@goserve/brain";
import { DeclineReasonRows, declineThenSave } from "../brain/DeclineReasonRows";

export const MIN_REASON = 20; // web app/src/lib/orders.ts
/** Web lib/kitchen.ts hhmm: "08:58" today, "1 Jan 10:00" on another day. */
export const kitchenTime = (iso: string, now: number = Date.now()): string => {
  const d = new Date(iso);
  return d.toDateString() === new Date(now).toDateString() ? hhmm(iso) : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${hhmm(iso)}`;
};

export interface OrderSheetProps {
  order: Order | null;
  visible: boolean;
  busy?: boolean;
  error?: string | null;
  onAccept: (order: Order) => void;
  onDecline: (order: Order, reason: string) => Promise<string | null>;
  onClose: () => void;
  /** The step it opens on (tests and previews): the decline step, with these words typed. */
  start?: { deciding?: boolean; reason?: string; picked?: StopCode };
  /** A2-S20: five reason rows on the decline step that fill the words; the picked code is saved after the decline. Left out: the step is as today. */
  reasonRows?: boolean;
  testID?: string;
}

/** Web's numbers (ui.css 96 to 98, 617 to 630, 1204). */
export const orderSheetLayout = ({ color, size }: InkTokens) =>
  ({
    back: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(38, 53, 40, 0.5)" },
    // .ui-order-sheet: 20 at the top and sides, 28 under (or the home bar); corners 16 on top; a 1 px line on top; the card
    sheet: { paddingTop: 20, paddingHorizontal: size.gutter, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: color.card },
    // .ui-sheet-head: the title and the time, 12 apart, 12 under; the title Bricolage 800 22 / 22
    head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 12 },
    title: { flexShrink: 1, ...inkType("display", 800, 22, 22), letterSpacing: -0.44, color: color.mdOnSurface },
    when: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // the dishes: DM Mono 20 on the page's 1.45 line, 8 apart
    lines: { gap: 8 },
    line: { ...inkType("mono", 400, 20, 29), color: color.mdOnSurface },
    rule: { marginVertical: 12 },
    error: { marginTop: 12, ...inkType("body", 600, 14, 20.3), color: color.mdError },
    // .ui-sheet-acts: 20 above; .ui-row-pair: two equal halves 12 apart
    acts: { paddingTop: 20 },
    pair: { flexDirection: "row", gap: 12 },
    half: { flex: 1, paddingHorizontal: 12 },
    // .ui-sheet-lead: 15 / 21.75, 12 under; .ui-kicker: DM Mono 12, 6 under; .ui-sheet-text: 3 rows, 10 and 12 inside, a 1 px line (2 when tapped)
    lead: { marginBottom: 12, ...inkType("body", 400, 15, 21.75), color: color.mdOnSurface },
    kicker: { marginBottom: 6, ...inkType("mono", 400, 12, 17.4), letterSpacing: 0.48, color: color.textMuted },
    text: { height: 91.6, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, backgroundColor: color.mdSurface, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface, textAlignVertical: "top" },
    textOn: { borderWidth: 2, borderColor: color.mdPrimary, paddingVertical: 9, paddingHorizontal: 11 },
    // .ui-sheet-count: the count and the least, 12 under the box; .ui-sheet-foot: 12 above, centred
    count: { marginTop: 12, flexDirection: "row", justifyContent: "space-between" },
    small: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    foot: { marginTop: 12, ...inkType("mono", 400, 12, 17.4), color: color.textMuted, textAlign: "center" },
  }) as const;

export const OrderSheet: React.FC<OrderSheetProps> = ({ order, visible, busy = false, error = null, onAccept, onDecline, onClose, start, reasonRows = false, testID = "order-sheet" }) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const s = orderSheetLayout(tokens);
  const [deciding, setDeciding] = useState(start?.deciding ?? false);
  const [reason, setReason] = useState(start?.reason ?? "");
  const [focus, setFocus] = useState(false);
  const [declineError, setDeclineError] = useState<string | null>(null);
  const [picked, setPicked] = useState<StopCode | null>(start?.picked ?? null);

  if (!order || !visible) return null;

  const no = order.displayId || order.id.slice(0, 8);
  const placed = `Placed ${kitchenTime(order.createdAt)}`;
  const long = reason.trim().length >= MIN_REASON;
  const decline = async () => {
    if (!long) return;
    const err = await declineThenSave(() => onDecline(order, reason.trim()), order.id, reasonRows ? picked : null, reason.trim());
    if (err) setDeclineError(err);
    else { setDeciding(false); setReason(""); setPicked(null); onClose(); }
  };
  const note = order.kitchenNotes?.trim();

  return (
    <Modal transparent animationType="slide" visible statusBarTranslucent navigationBarTranslucent onRequestClose={deciding ? () => setDeciding(false) : onClose}>
      <Pressable style={[s.back as ViewStyle, { backgroundColor: "transparent" }]} onPress={onClose}>
        <InkScrim />
        <Pressable testID={testID} onPress={() => {}} accessibilityViewIsModal accessibilityLabel={deciding ? `Decline order ${no}` : `Order ${no}`}
          style={[s.sheet as ViewStyle, { paddingBottom: Platform.OS === "ios" ? Math.max(28, insets.bottom) : 28 + insets.bottom }]}>
          {!deciding ? (
            <>
              <View style={s.head as ViewStyle}>
                <Text style={s.title as TextStyle} accessibilityRole="header">No. {no}</Text>
                <Text style={s.when}>{placed}</Text>
              </View>
              {/* web story 1455 (board KO1): only what the cook needs: no prices, no address, no amount */}
              <View style={s.lines as ViewStyle}>{order.items.map((i, n) => <Text key={i.id || n} style={s.line}>{i.quantity} × {i.name}</Text>)}</View>
              {note ? <><View style={s.rule}><InkSlipRule /></View><NoteBand text={note} /></> : null}
              {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
              <View style={s.acts as ViewStyle}>
                <View style={s.pair as ViewStyle}>   {/* web story 1695: Decline left, Accept last (right), equal halves */}
                  <InkButton variant="ghostDanger" label="Decline" accessibilityLabel={`Decline ${no}`} onPress={() => setDeciding(true)} style={s.half} testID="order-decline" />
                  <InkButton label="Accept" accessibilityLabel={`Accept ${no}`} onPress={() => onAccept(order)} disabled={busy} style={s.half} testID="order-accept" />
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={s.head as ViewStyle}>
                <Text style={s.title as TextStyle} accessibilityRole="header">Can't take No. {no}?</Text>
                <Text style={s.when}>{placed}</Text>
              </View>
              <Text style={s.lead}>Tell the customer why. They read these exact words on their phone, so write a full sentence.</Text>
              {reasonRows ? <DeclineReasonRows value={picked} onPick={(code, words) => { setPicked(code); setReason(words); }} /> : null}
              <Text style={s.kicker}>Reason</Text>
              <TextInput testID="decline-why" accessibilityLabel="Reason" multiline value={reason} onChangeText={setReason} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
                placeholderTextColor={mixColor(tokens.color.textMuted, tokens.color.mdSurface, 0.65)} style={[s.text as TextStyle, focus && (s.textOn as TextStyle)]} />
              <View style={s.count as ViewStyle}><Text style={s.small}>{reason.trim().length} characters</Text><Text style={s.small}>at least {MIN_REASON}</Text></View>
              {declineError ? <Text accessibilityRole="alert" style={s.error}>{declineError}</Text> : null}
              <View style={s.acts as ViewStyle}>
                <View style={s.pair as ViewStyle}>   {/* web story 1703: red Decline left, Back last (right) */}
                  <InkButton variant="danger" offOpacity={0.4} label="Decline" onPress={() => void decline()} disabled={!long || busy} style={s.half} testID="decline-confirm" />
                  <InkButton variant="ghost" label="Back" onPress={() => setDeciding(false)} style={s.half} testID="decline-back" />
                </View>
              </View>
              <Text style={s.foot}>Under {MIN_REASON} characters the red button stays asleep</Text>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};
