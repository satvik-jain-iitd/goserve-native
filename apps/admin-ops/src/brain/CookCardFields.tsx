// 5-S20: a dish's cook card, typed in a sheet of its own (QA's pick 12 Dec), opened from one row "Cook card ›" at the end
// of the dish sheet, so the dish sheet keeps its size. The save is a prop (saveCookCard of 5-S16 when the screen wires it).
import React, { useState } from "react";
import { View, Text, Pressable, type TextStyle, type ViewStyle } from "react-native";
import { InkButton, InkDangerSheet, InkSheetField, dangerLayout, pinLayout, useInk } from "@goserve/ui-components";
import { checkCookCard, type CookCard, type CookMode } from "@goserve/brain";

const NUMBERS = ["portionsPerBatch", "smallestBatch", "cookMin", "holdMin"] as const;
type NumberField = (typeof NUMBERS)[number];
export type CookCardText = { mode: CookMode } & Record<NumberField, string>;
export type CookCardProblems = Partial<Record<NumberField, string>>;

const LABEL: Record<NumberField, string> = { portionsPerBatch: "Plates a batch", smallestBatch: "Smallest batch", cookMin: "Cook time (min)", holdMin: "Hold time (min)" };
const MODES: [CookMode, string][] = [["batch", "Batch"], ["to_order", "To order"]];

export const cookCardTextOf = (c: CookCard | null): CookCardText => ({
  mode: c?.mode ?? "batch",
  ...(Object.fromEntries(NUMBERS.map((f) => [f, c?.[f] == null ? "" : String(c[f])])) as Record<NumberField, string>),
});

/** checkCookCard's words name the field first; the one about holding belongs to Hold time. */
const fieldOf = (problem: string): NumberField => NUMBERS.find((f) => problem.startsWith(f)) ?? "holdMin";
/** The words sit under their own box, so the field name goes; another field is named by its label. "portionsPerBatch must be 1 or more" -> "Must be 1 or more". */
const plainWords = (problem: string): string => {
  let w = problem;
  for (const f of NUMBERS) w = w.startsWith(`${f} `) ? w.slice(f.length + 1) : w.replaceAll(f, LABEL[f].toLowerCase());
  return w.charAt(0).toUpperCase() + w.slice(1);
};
const num = (t: string) => (t.trim() === "" ? null : Number(t));

/** A bad card sends nothing and puts each problem at its field; a good one is saved once. Never throws past onSave. */
export async function saveCookCardText(dish: { id: string; name: string }, t: CookCardText, onSave: (c: CookCard) => Promise<string | null>): Promise<{ problems: CookCardProblems; error: string | null }> {
  const batch = t.mode === "batch";
  const card = { dishId: dish.id, dishName: dish.name, mode: t.mode, ...Object.fromEntries(NUMBERS.map((f) => [f, batch ? num(t[f]) : null])) } as CookCard;
  const problems: CookCardProblems = {};
  for (const p of checkCookCard(card)) problems[fieldOf(p)] ??= plainWords(p);
  if (Object.keys(problems).length) return { problems, error: null };
  return { problems, error: await onSave(card) };
}

export interface CookCardFieldsProps {
  dish: { id: string; name: string };
  card: CookCard | null;
  onSave: (c: CookCard) => Promise<string | null>;
  /** After a good save. */
  onDone?: () => void;
  /** A preview or a test: the words and problems at the start. */
  start?: { text: CookCardText; problems?: CookCardProblems };
  testID?: string;
}

/** The sheet's inside: the Batch / To order bar, four number boxes (batch only), Save. */
export const CookCardFields: React.FC<CookCardFieldsProps> = ({ dish, card, onSave, onDone, start, testID = "cook-card" }) => {
  const { tokens } = useInk();
  const dl = dangerLayout(tokens);
  const bar = pinLayout(tokens);
  const [t, setT] = useState<CookCardText>(start?.text ?? cookCardTextOf(card));
  const [problems, setProblems] = useState<CookCardProblems>(start?.problems ?? {});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const out = await saveCookCardText(dish, t, onSave).catch(() => ({ problems: {}, error: "Could not save. Try again." }));
    setBusy(false); setProblems(out.problems); setError(out.error);
    if (!out.error && !Object.keys(out.problems).length) onDone?.();
  };
  const box = (f: NumberField) => (
    <View style={dl.twoPart as ViewStyle}>
      <InkSheetField label={LABEL[f]} mono keyboardType="number-pad" value={t[f]} onChangeText={(v) => setT({ ...t, [f]: v })} testID={`${testID}-${f}`} />
      {problems[f] ? <Text accessibilityRole="alert" style={dl.error as TextStyle}>{problems[f]}</Text> : null}
    </View>
  );
  return (
    <View testID={testID} style={{ paddingTop: 16, gap: 16 }}>
      <View style={bar.bar as ViewStyle} accessibilityRole="radiogroup" accessibilityLabel="How it is cooked">
        {MODES.map(([k, w], i) => (
          <Pressable key={k} style={[bar.barItem as ViewStyle, i > 0 && (bar.barRule as ViewStyle), t.mode === k && (bar.barOn as ViewStyle)]} onPress={() => setT({ ...t, mode: k })}
            accessibilityRole="radio" aria-checked={t.mode === k} testID={`${testID}-${k}`}>
            <Text style={[bar.barText, t.mode === k && bar.barTextOn] as TextStyle[]}>{w}</Text>
          </Pressable>
        ))}
      </View>
      {t.mode === "batch" && (
        <>
          <View style={dl.two as ViewStyle}>{box("portionsPerBatch")}{box("smallestBatch")}</View>
          <View style={dl.two as ViewStyle}>{box("cookMin")}{box("holdMin")}</View>
        </>
      )}
      {error ? <Text accessibilityRole="alert" style={dl.error as TextStyle}>{error}</Text> : null}
      <InkButton label="Save" onPress={() => void save()} waiting={busy} disabled={busy} testID={`${testID}-save`} />
    </View>
  );
};

/** The sheet of its own, for the dish sheet's "Cook card ›" row. */
export const CookCardSheet: React.FC<CookCardFieldsProps & { onClose: () => void }> = ({ onClose, ...p }) => (
  <InkDangerSheet title="Cook card" kicker={p.dish.name} onClose={onClose} testID="cook-card-sheet">
    <CookCardFields {...p} onDone={p.onDone ?? onClose} />
  </InkDangerSheet>
);
