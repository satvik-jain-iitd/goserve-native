// Port of origin/main:app/src/screens/FeedbackSheet.tsx (customer topics, words only).
import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Palette, Radius, Spacing } from "@goserve/design-system";

export const TEXT_MAX = 300;
export const CUSTOMER_TOPICS = ["Ordering", "Tracking my order", "Paying the rider", "Something else"];
const SENT_CARD = { title: "Sent. Thank you.", line: "The GoServe team reads every note. Yours makes the app better for everyone." };

export type FeedbackReport = { text: string; topic: string; screen: string; order: { id: string; status: string } | null };

type Props = {
  open: boolean;
  onClose: () => void;
  screen: string;
  order: { id: string; status: string } | null;
  send: (report: FeedbackReport) => Promise<unknown>;
  topics?: string[];
};

export default function FeedbackSheet({ open, onClose, screen, order, send, topics = CUSTOMER_TOPICS }: Props) {
  const [text, setText] = useState("");
  const [topic, setTopic] = useState(topics[0]);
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
    setBusy(true); setError(null); setCard(null);
    try {
      await send({ text: text.trim().slice(0, TEXT_MAX), topic, screen, order });
      setCard(SENT_CARD); setText(""); onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
        <View style={s.back}>
          <View style={s.sheet} accessibilityViewIsModal accessibilityLabel="Feedback">
            <Text style={s.h2}>Feedback</Text>
            <Text style={s.label}>What happened?</Text>
            <TextInput style={[s.input, s.area]} value={text} onChangeText={setText} maxLength={TEXT_MAX} multiline numberOfLines={4} textAlignVertical="top" />
            <Text style={s.label}>What were you doing?</Text>
            {/* ponytail: web <select> rendered as a stacked list of rows, a picker sheet if topics grow */}
            <View style={s.input}>
              {topics.map((t) => (
                <Pressable key={t} onPress={() => setTopic(t)} style={s.opt} accessibilityRole="radio" accessibilityState={{ selected: t === topic }}>
                  <Text style={[s.optText, t === topic && s.optOn]}>{t}</Text>
                </Pressable>
              ))}
            </View>
            {error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
            <View style={s.pair}>
              <Pressable style={[s.btn, s.ghost]} onPress={onClose}><Text style={s.ghostText}>Close</Text></Pressable>
              <Pressable style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={submit}><Text style={s.btnText}>{busy ? "Sending…" : "Send"}</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
      {card && (
        <Pressable style={s.card} onPress={() => setCard(null)} accessibilityRole="text" testID="feedback-sent">
          <Text style={s.cardTitle}>{card.title}</Text>
          <Text style={s.cardLine}>{card.line}</Text>
        </Pressable>
      )}
    </>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { backgroundColor: Palette.surface, padding: Spacing.lg ?? 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  h2: { fontSize: 20, fontWeight: "700", color: Palette.ink, marginBottom: 12 },
  label: { fontSize: 14, fontWeight: "600", color: Palette.ink, marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: Palette.muted, borderRadius: Radius.sm, backgroundColor: Palette.surface, color: Palette.ink, padding: 10 },
  area: { minHeight: 96 },
  opt: { paddingVertical: 8 },
  optText: { color: Palette.ink, fontSize: 15 },
  optOn: { color: Palette.primary, fontWeight: "700" },
  error: { color: Palette.error, marginTop: 10 },
  pair: { flexDirection: "row", gap: 12, marginTop: 16 },
  btn: { flex: 1, height: 48, borderRadius: Radius.sm, backgroundColor: Palette.primary, alignItems: "center", justifyContent: "center" },
  btnText: { color: Palette.surface, fontWeight: "700", fontSize: 16 },
  ghost: { backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.primary },
  ghostText: { color: Palette.primary, fontWeight: "700", fontSize: 16 },
  card: { position: "absolute", left: 16, right: 16, bottom: 24, backgroundColor: Palette.ink, borderRadius: Radius.sm, padding: 14 },
  cardTitle: { color: Palette.surface, fontWeight: "700", marginBottom: 4 },
  cardLine: { color: Palette.surface },
});
