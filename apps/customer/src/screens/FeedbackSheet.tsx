// Port of web 62d2cf4:app/src/screens/FeedbackSheet.tsx, the customer's sheet (story 2004, frame fbv1 3): "Help us improve",
// one free box of up to 500 letters, no topic list, no order tied. Close on the left, Send last on the right (story 1701).
// After a send the sheet closes and a thank-you card shows for 6 s or until it is tapped.
// Parity pass 1 (state feedback-sheet), from web's numbers as a phone draws them: the shared sheet with its glass, the shared
// form field (.ui-field: a 12 mono label 4 over a box of 4 rows, 115 high, with the form's own line), the pair of 44 high
// buttons 28 under the box (the sheet's 12 plus 16).
// A note made with no network is kept on the phone and sent later (web queueReport, SAVED_CARD): the app's send answers
// "saved" then, and the card says so. ponytail: web's card also goes at the next tap anywhere; here it goes after 6 s or a tap on it.
import React, { useEffect, useState } from "react";
import { Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkField, InkInput, InkSheet, InkSmallButton, inkType, sheetLayout, useInk, type InkTokens } from "@goserve/ui-components";

export const TEXT_MAX = 300;
export const CUSTOMER_MAX = 500;   // story 2004 (owner, 7 Dec 2026): "maximum 500 characters"
export const CUSTOMER_TOPICS = ["Ordering", "Tracking my order", "Paying the rider", "Something else"];
export const SENT_CARD = { title: "Sent. Thank you.", line: "The GoServe team reads every note. Yours makes the app better for everyone." };
export const SAVED_CARD = { title: "Saved on this phone.", line: "It goes to the team the moment you are back online." };
export const EMPTY_LINE = "Write a few words first.";

export type FeedbackReport = { text: string; topic: string; screen: string; order: { id: string; status: string } | null };

type Props = {
  open: boolean;
  onClose: () => void;
  screen: string;
  order: { id: string; status: string } | null;   // kept for the staff apps' sheet; the customer's ties no order (story 2004)
  send: (report: FeedbackReport) => Promise<unknown>;
  topics?: string[];
};

/** Web's numbers: the pair 28 under the box; the error line (.ui-field-error); the card (app.css 84 to 86). */
export const feedbackLayout = ({ color }: InkTokens) =>
  ({
    pair: { flexDirection: "row", gap: 12, paddingTop: 16 },
    half: { flex: 1 },
    error: { ...inkType("body", 600, 14, 19.6), color: color.mdError },
    // .feedback-sent: 20 from the sides, 84 above the foot, 16 / 20 inside, a 4 px brand line at the left, corners 6
    card: { position: "absolute", left: 20, right: 20, bottom: 84, maxWidth: 512, alignSelf: "center", paddingVertical: 16, paddingHorizontal: 20, borderWidth: 1, borderLeftWidth: 4, borderColor: color.mdOutlineVariant, borderLeftColor: color.mdPrimary, borderRadius: 6, backgroundColor: color.mdSurface, boxShadow: [{ offsetX: 0, offsetY: 8, blurRadius: 24, spreadDistance: 0, color: "rgba(0, 0, 0, 0.25)" }], zIndex: 45 },
    cardTitle: { marginBottom: 6, ...inkType("display", 800, 22, 24.2), letterSpacing: -0.22, color: color.mdPrimary },
    cardLine: { ...inkType("body", 400, 15, 21), color: color.mdOnSurface },
  }) as const;

export default function FeedbackSheet({ open, onClose, screen, send }: Props) {
  const { tokens } = useInk();
  const s = feedbackLayout(tokens);
  const sheet = sheetLayout(tokens);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState<typeof SENT_CARD | null>(null);

  useEffect(() => { if (open) setError(null); }, [open]);
  useEffect(() => {
    if (!card) return;
    const t = setTimeout(() => setCard(null), 6000);
    return () => clearTimeout(t);
  }, [card]);

  async function submit() {
    if (!text.trim()) { setError(EMPTY_LINE); return; }
    setBusy(true); setError(null); setCard(null);
    try {
      const got = await send({ text: text.trim().slice(0, CUSTOMER_MAX), topic: "Something else", screen, order: null });
      setCard(got === "saved" ? SAVED_CARD : SENT_CARD); setText(""); onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <>
      {open && (
        <InkSheet label="Help us improve" onClose={onClose} testID="feedback-sheet">
          <View style={sheet.head as ViewStyle}><Text accessibilityRole="header" style={sheet.title}>Help us improve</Text></View>
          <InkField label="How can we improve?">
            <InkInput plain rows={4} style={{ height: 4 * 23.2 + 22 }} maxLength={CUSTOMER_MAX} placeholder="Write anything. We read every note."
              accessibilityLabel="How can we improve?" value={text} onChangeText={setText} testID="feedback-text" />
          </InkField>
          {error && <Text accessibilityRole="alert" style={s.error as TextStyle}>{error}</Text>}
          <View style={s.pair as ViewStyle}>
            <View style={s.half}><InkSmallButton label="Close" ghost onPress={onClose} testID="feedback-close" /></View>
            <View style={s.half}><InkSmallButton label={busy ? "Sending…" : "Send"} disabled={busy} onPress={() => void submit()} testID="feedback-send" /></View>
          </View>
        </InkSheet>
      )}
      {card && (
        <Pressable style={s.card as ViewStyle} onPress={() => setCard(null)} accessibilityRole="text" accessibilityLiveRegion="polite" testID="feedback-sent">
          <Text style={s.cardTitle as TextStyle}>{card.title}</Text>
          <Text style={s.cardLine as TextStyle}>{card.line}</Text>
        </Pressable>
      )}
    </>
  );
}
