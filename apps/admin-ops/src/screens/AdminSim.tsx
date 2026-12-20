// Port of web origin/main:app/src/screens/AdminSim.tsx (ac13c7ab): the admin Simulator.
// Two groups, Kitchens and Riders, each with its own seed button; Start over at the end. Every tap is one call.
// Orders are placed by people, never by the simulator.
import React, { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, type TextStyle, type ViewStyle } from "react-native";
import { DangerSheet, InkButton, InkField, InkInput, InkSwitch, inkType, ScrollCue, useInk, type InkTokens } from "@goserve/ui-components";
import { adminLayout } from "./adminLayout";
import { apiClient } from "@goserve/api-client";

/** SIM-0: a live build with no simulator call. Web calls the n8n gs-sim webhook (app/src/lib/sim.ts); native has no such call yet. */
export const SIM_NOT_CONNECTED = "Could not load the simulator. It is not connected in this app yet.";

export type Knobs = { reject_pct: number; sold_out_pct: number; delay_pct: number; rider_drop_pct: number; demo?: boolean };
export type SimAction = "status" | "seed_kitchens" | "seed_riders" | "reset" | "tick" | "enable" | "disable" | "knobs";
export type SimAnswer = { ok: boolean; knobs?: Knobs; enabled?: boolean; skipped?: boolean; kitchens?: number; kitchens_real?: number; kitchens_open?: number; riders?: number; riders_real?: number; riders_online?: number; dishes?: number; riders_moved?: number; kitchens_flipped?: number; dishes_flipped?: number; riders_flipped?: number };
export type CallSim = (action: SimAction, params: Record<string, number | string | boolean>) => Promise<SimAnswer>;

export const SEED_DEFAULTS = { riders_per_kitchen: 4, online_pct: 70 };
export const KNOB_DEFAULTS: Knobs = { reject_pct: 5, sold_out_pct: 3, delay_pct: 10, rider_drop_pct: 2 };
export const groupLine = (synthetic?: number, real?: number) => `${synthetic ?? 0} synthetic · ${real ?? 0} real`;
export const countsLine = (a: SimAnswer) => `${a.kitchens ?? 0} kitchens · ${a.riders ?? 0} riders (${a.riders_online ?? 0} online) · ${a.dishes ?? 0} dishes`;
export const tickLine = (a: SimAnswer) =>
  a.skipped ? "Tick: the city is off, nothing moved."
    : `Tick: ${a.riders_moved ?? 0} riders moved, ${a.kitchens_flipped ?? 0} kitchen${a.kitchens_flipped === 1 ? "" : "s"} flipped, ${a.dishes_flipped ?? 0} dishes flipped, ${a.riders_flipped ?? 0} rider${a.riders_flipped === 1 ? "" : "s"} flipped.`;

/** ponytail: a stand-in for the web simulator webhook (lib/sim.ts callSim). It keeps counts in memory only and touches no kitchen, rider or order. Pass `callSim` when the real one exists. */
export function memorySim(): CallSim {
  let st: SimAnswer = { ok: true, enabled: false, kitchens: 0, kitchens_real: 0, kitchens_open: 0, riders: 0, riders_real: 0, riders_online: 0, dishes: 0, knobs: { ...KNOB_DEFAULTS } };
  return async (action, params) => {
    if (action === "seed_kitchens") st = { ...st, kitchens: 10, kitchens_open: 10, dishes: 120 };
    if (action === "seed_riders") { const n = (st.kitchens ?? 0) * Number(params.riders_per_kitchen ?? SEED_DEFAULTS.riders_per_kitchen); st = { ...st, riders: n, riders_online: Math.round((n * Number(params.online_pct ?? SEED_DEFAULTS.online_pct)) / 100) }; }
    if (action === "reset") { const gone = { ok: true, kitchens: st.kitchens, riders: st.riders, dishes: st.dishes }; st = { ...st, kitchens: 0, kitchens_open: 0, riders: 0, riders_online: 0, dishes: 0 }; return gone; }
    if (action === "enable") st = { ...st, enabled: true };
    if (action === "disable") st = { ...st, enabled: false };
    if (action === "knobs") st = { ...st, knobs: { ...st.knobs!, ...(params as Partial<Knobs>) } };
    if (action === "tick") return st.enabled ? { ok: true, riders_moved: st.riders_online, kitchens_flipped: 0, dishes_flipped: 0, riders_flipped: 0 } : { ok: true, skipped: true };
    return { ...st };
  };
}

const FIELDS: { key: keyof typeof SEED_DEFAULTS; label: string; min: number; max: number }[] = [
  { key: "riders_per_kitchen", label: "Riders per kitchen", min: 1, max: 20 }, { key: "online_pct", label: "Riders online %", min: 0, max: 100 },
];
const KNOBS: { key: Exclude<keyof Knobs, "demo">; label: string }[] = [
  { key: "reject_pct", label: "Kitchen turns the order away %" }, { key: "sold_out_pct", label: "Item sold out %" },
  { key: "delay_pct", label: "Kitchen is slow %" }, { key: "rider_drop_pct", label: "Rider drops out %" },
];
const clamp = (text: string, min: number, max: number) => Math.min(max, Math.max(min, Number(text.replace(/\D/g, "")) || 0));

export interface AdminSimProps {
  callSim?: CallSim;
  /** For tests: the first answer, so the screen does not wait for a call. */
  initial?: SimAnswer;
  /** web's dev city only (VITE_SIM_CLEAR and the database's own yes): Clear everything is shown. ponytail: native has no such flag yet. */
  clearAllowed?: boolean;
  /** A preview or a test: the Clear everything sheet open at the start. */
  startClearing?: boolean;
  testID?: string;
}

export const AdminSim: React.FC<AdminSimProps> = ({ callSim, initial, clearAllowed = false, startClearing = false, testID = "admin-sim" }) => {
  // SIM-0: the memory stand-in is for picture builds only. In a live build it showed its own zeros as if they were the city.
  const [call] = useState<CallSim | null>(() => callSim ?? (apiClient.live ? null : memorySim()));
  const [state, setState] = useState<SimAnswer | null>(initial ?? null);
  const [form, setForm] = useState(SEED_DEFAULTS);
  const [knobs, setKnobs] = useState<Knobs>(initial?.knobs ?? KNOB_DEFAULTS);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(call ? null : SIM_NOT_CONNECTED);
  const [open, setOpen] = useState<"kitchen" | "rider" | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetWord, setResetWord] = useState("");
  const closeReset = () => { setResetting(false); setResetWord(""); };
  const [clearing, setClearing] = useState(startClearing && clearAllowed);
  const [clearWord, setClearWord] = useState("");

  const run = async (go: () => Promise<SimAnswer>, say: (a: SimAnswer) => string, apply: (a: SimAnswer) => void) => {
    if (!call) return setError(SIM_NOT_CONNECTED);
    setBusy(true); setError(null); setNote(null);
    try { const a = await go(); apply(a); setNote(say(a)); }
    catch { setError("Something went wrong. Please try again."); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    if (initial || !call) return;
    call("status", {}).then((a) => { setState(a); if (a.knobs) setKnobs(a.knobs); }, () => setError("Could not reach the simulator."));
  }, [call, initial]);

  const counts = (a: SimAnswer) => setState((s) => ({ ...(s ?? { ok: true }), ...a }));
  const seedKitchens = () => run(() => call!("seed_kitchens", {}), (a) => `Seeded: ${a.kitchens} kitchens, ${a.dishes} dishes.`, counts);
  const seedRiders = () => run(() => call!("seed_riders", form), (a) => `Seeded: ${a.riders} riders.`, counts);
  const saveKnobs = () => run(() => call!("knobs", knobs), () => "Scenario saved.", (a) => { if (a.knobs) setKnobs(a.knobs); });
  const reset = () => { closeReset(); void run(() => call!("reset", {}), (a) => `Removed: ${a.kitchens} kitchens, ${a.riders} riders, ${a.dishes} dishes.`, () => counts({ ok: true, kitchens: 0, kitchens_open: 0, riders: 0, riders_online: 0, dishes: 0 })); };
  const demo = (on: boolean) => run(() => call!("knobs", { demo: on }), (a) => (a.knobs?.demo ? "Demo mode is on. The city stays steady and quick." : "Demo mode is off. Your old numbers are back."), (a) => { if (a.knobs) setKnobs(a.knobs); });
  const toggle = (on: boolean) => run(() => call!(on ? "enable" : "disable", {}), (a) => (a.enabled ? "The city moves every minute." : "The city stands still."), (a) => counts({ ok: true, enabled: a.enabled }));
  const tick = () => run(() => call!("tick", {}), tickLine, () => undefined);

  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const m = simLayout(tokens);
  const field = (key: string, label: string, value: number, set: (n: number) => void, min: number, max: number) => (
    <InkField key={key} label={label}>
      <InkInput plain mono keyboardType="number-pad" value={String(value)} onChangeText={(t) => set(clamp(t, min, max))} accessibilityLabel={label} testID={`sim-${key}`} />
    </InkField>
  );
  const knobField = (f: { key: Exclude<keyof Knobs, "demo">; label: string }) => field(f.key, f.label, knobs[f.key], (n) => setKnobs({ ...knobs, [f.key]: n }), 0, 100);
  const small = (label: string, onPress: () => void, o: { danger?: boolean; testID?: string } = {}) => (
    <Pressable style={[m.ghost as ViewStyle, o.danger && (m.ghostDanger as ViewStyle), busy && (m.off as ViewStyle)]} disabled={busy} onPress={onPress} accessibilityRole="button" testID={o.testID}>
      <Text style={[m.ghostText as TextStyle, o.danger && { color: tokens.color.mdError }]}>{label}</Text>
    </Pressable>
  );
  const sw = (label: string, sub: string, value: boolean, onChange: (v: boolean) => void, id: string) => (
    <View style={a.row as ViewStyle}>
      <View style={a.label as ViewStyle}><Text style={a.rowLabel as TextStyle}>{label}</Text><Text style={a.rowSub as TextStyle}>{sub}</Text></View>
      <InkSwitch label={label} value={value} disabled={busy || !state} onValueChange={onChange} testID={id} />
    </View>
  );
  const details = (id: "kitchen" | "rider", title: string, summary: string, body: React.ReactNode) => (
    <View>
      <Pressable style={m.summary as ViewStyle} onPress={() => setOpen(open === id ? null : id)} accessibilityRole="button" accessibilityState={{ expanded: open === id }} testID={`sim-${id}-scenario`}>
        <Text style={m.summaryTitle as TextStyle}>{title}</Text><Text style={m.summaryMeta as TextStyle}>{summary}</Text>
        <Text style={[m.summaryGo as TextStyle, open === id && { transform: [{ rotate: "90deg" }] }]} accessibilityElementsHidden importantForAccessibility="no">›</Text>
      </Pressable>
      {open === id && <View style={m.form as ViewStyle}>{body}</View>}
    </View>
  );
  const groupHead = (word: string) => <Text style={a.h2 as TextStyle} accessibilityRole="header">{word}</Text>;

  return (
    <ScrollCue testID="sim-cue">{(cue) => (
    <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={a.pad as ViewStyle} testID={testID}>
      <Text style={a.metaText as TextStyle}>Synthetic only. Real kitchens, riders and orders never change.</Text>
      {error && <Text style={[a.errorNote as TextStyle, { paddingHorizontal: 0 }]} accessibilityRole="alert">{error}</Text>}
      {note && <Text style={m.note as TextStyle} accessibilityRole="summary">{note}</Text>}
      {state ? <Text style={m.counts as TextStyle} testID="sim-counts">{countsLine(state)}</Text> : error ? null : <Text style={a.metaText as TextStyle}>Loading the simulator</Text>}
      {sw("City moves every minute", "Riders walk, a few kitchens and dishes flip", state?.enabled === true, (v) => void toggle(v), "sim-on")}
      {sw("Demo mode", "No flips, no turned-away orders, quick kitchens and riders", knobs.demo === true, (v) => void demo(v), "sim-demo")}
      <View style={m.padY as ViewStyle}>{small("Tick now", () => void tick(), { testID: "sim-tick" })}</View>

      <View style={a.group as ViewStyle} accessibilityLabel="Kitchens">
        {groupHead("Kitchens")}
        <Text style={a.metaText as TextStyle}>{state ? groupLine(state.kitchens, state.kitchens_real) : ""}</Text>
        {details("kitchen", "Kitchen scenario", `Turns away ${knobs.reject_pct}% · sold out ${knobs.sold_out_pct}% · slow ${knobs.delay_pct}%`, (
          <>
            {KNOBS.filter((f) => f.key !== "rider_drop_pct").map(knobField)}
            <View style={m.acts as ViewStyle}><InkButton label="Save the kitchen scenario" onPress={() => void saveKnobs()} disabled={busy} /></View>
            <Text style={a.metaText as TextStyle}>Orders are placed by people, never by the simulator. These numbers say how often a programmed kitchen turns one away or runs slow.</Text>
          </>
        ))}
        <View style={m.flush as ViewStyle}>
          <View style={m.acts as ViewStyle}><InkButton label="Seed the kitchens" onPress={() => void seedKitchens()} disabled={busy} testID="sim-seed-kitchens" /></View>
          <Text style={a.metaText as TextStyle}>Ten Delhi kitchens, menus and photos. Riders stay.</Text>
        </View>
      </View>

      <View style={a.group as ViewStyle} accessibilityLabel="Riders">
        {groupHead("Riders")}
        <Text style={a.metaText as TextStyle}>{state ? groupLine(state.riders, state.riders_real) : ""}</Text>
        {details("rider", "Rider scenario", `${form.riders_per_kitchen} per kitchen · ${form.online_pct}% online · drops out ${knobs.rider_drop_pct}%`, (
          <>
            {FIELDS.map((f) => field(f.key, f.label, form[f.key], (n) => setForm({ ...form, [f.key]: n }), f.min, f.max))}
            {KNOBS.filter((f) => f.key === "rider_drop_pct").map(knobField)}
            <View style={m.acts as ViewStyle}><InkButton label="Save the rider scenario" onPress={() => void saveKnobs()} disabled={busy} /></View>
            <Text style={a.metaText as TextStyle}>Riders per kitchen and the online share are used the next time you seed the riders. The drop-out number is saved with the scenario.</Text>
          </>
        ))}
        <View style={m.acts as ViewStyle}><InkButton variant="ghost" label="Seed the riders" onPress={() => void seedRiders()} disabled={busy} testID="sim-seed-riders" /></View>
      </View>

      <View style={a.group as ViewStyle} accessibilityLabel="Start over">
        {groupHead("Start over")}
        <View style={m.startActs as ViewStyle}>
          {small("Reset the city", () => setResetting(true), { testID: "sim-reset" })}
          {clearAllowed && small("Clear everything", () => setClearing(true), { danger: true, testID: "sim-clear" })}
        </View>
        <Text style={a.metaText as TextStyle}>{clearAllowed ? "Everything goes. Logs and accounts stay. Seed brings it back." : "Reset removes the synthetic kitchens, riders and dishes. Real ones stay."}</Text>
      </View>
      {resetting && (
        <DangerSheet title="Reset the city?" kicker="Synthetic only · cannot be undone" sentence="Remove every synthetic kitchen, rider and dish? Real ones stay."
          facts={[["Goes", "Every synthetic kitchen, rider and dish."], ["Stays", "Real kitchens, riders and orders, and every account."]]}
          word="RESET" value={resetWord} onValue={setResetWord} confirmLabel="Reset" leaveLabel="Keep the city"
          busy={busy} onConfirm={reset} onClose={closeReset} />
      )}
      {clearing && (
        // ponytail: native's simulator keeps no server data, so Clear only empties its own counts; web's clearAll empties the dev city.
        <DangerSheet title="Clear everything?" kicker="Dev only · cannot be undone" sentence="This empties the dev city. Seed the kitchens brings it back."
          facts={[["Goes", "Every kitchen and dish, every rider, orders, order events, ratings, payments, tracking."], ["Stays", "Run log, decision log, and every account."]]}
          word="CLEAR" value={clearWord} onValue={setClearWord} confirmLabel="Clear" leaveLabel="Keep the city"
          busy={busy} onConfirm={() => { setClearing(false); setClearWord(""); reset(); }} onClose={() => { setClearing(false); setClearWord(""); }} />
      )}
    </ScrollView>
    )}</ScrollCue>
  );
};

/** Web's simulator parts (ui.css 438, 446, 465, 335, 551 to 553): the counts line 8 under the first line, left; a closed
 *  scenario row (12 above and below, 48 on the right for the arrow, a line under); buttons 8 under it; a ghost button keeps its width. */
export const simLayout = ({ color, size }: InkTokens) =>
  ({
    counts: { marginTop: 8, ...inkType("mono", 400, 11, 15.95), color: color.textMuted },
    note: { marginTop: 8, ...inkType("body", 400, 12, 17.4), color: color.textMuted },
    padY: { paddingVertical: 12, alignItems: "flex-start" },
    ghost: { minHeight: 44, paddingHorizontal: 24, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, alignItems: "center", justifyContent: "center" },
    ghostDanger: { borderColor: color.mdError },
    ghostText: { ...inkType("body", 600, 16, 23.2), color: color.mdPrimary },
    off: { opacity: 0.5 },
    summary: { gap: 2, paddingTop: 12, paddingBottom: 12, paddingRight: 48, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    summaryTitle: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    summaryMeta: { ...inkType("body", 600, 14, 20.3), color: color.textMuted },
    summaryGo: { position: "absolute", right: 8, top: "50%", marginTop: -13, ...inkType("body", 400, 18, 26), color: color.mdOnSurface },
    form: { gap: 16, paddingTop: 16 },
    flush: { gap: 16 },
    acts: { gap: 8, paddingTop: 8 },
    startActs: { gap: 8, paddingTop: 8, paddingBottom: 12 },
  }) as const;
