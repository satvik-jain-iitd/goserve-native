// Port of web origin/main:app/src/screens/AdminSim.tsx (ac13c7ab): the admin Simulator.
// Two groups, Kitchens and Riders, each with its own seed button; Start over at the end. Every tap is one call.
// Orders are placed by people, never by the simulator.
import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Switch, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { DangerSheet } from "@goserve/ui-components";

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
  testID?: string;
}

export const AdminSim: React.FC<AdminSimProps> = ({ callSim, initial, testID = "admin-sim" }) => {
  const [call] = useState<CallSim>(() => callSim ?? memorySim());
  const [state, setState] = useState<SimAnswer | null>(initial ?? null);
  const [form, setForm] = useState(SEED_DEFAULTS);
  const [knobs, setKnobs] = useState<Knobs>(initial?.knobs ?? KNOB_DEFAULTS);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<"kitchen" | "rider" | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetWord, setResetWord] = useState("");
  const closeReset = () => { setResetting(false); setResetWord(""); };

  const run = async (go: () => Promise<SimAnswer>, say: (a: SimAnswer) => string, apply: (a: SimAnswer) => void) => {
    setBusy(true); setError(null); setNote(null);
    try { const a = await go(); apply(a); setNote(say(a)); }
    catch { setError("Something went wrong. Please try again."); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    if (initial) return;
    call("status", {}).then((a) => { setState(a); if (a.knobs) setKnobs(a.knobs); }, () => setError("Could not reach the simulator."));
  }, [call, initial]);

  const counts = (a: SimAnswer) => setState((s) => ({ ...(s ?? { ok: true }), ...a }));
  const seedKitchens = () => run(() => call("seed_kitchens", {}), (a) => `Seeded: ${a.kitchens} kitchens, ${a.dishes} dishes.`, counts);
  const seedRiders = () => run(() => call("seed_riders", form), (a) => `Seeded: ${a.riders} riders.`, counts);
  const saveKnobs = () => run(() => call("knobs", knobs), () => "Scenario saved.", (a) => { if (a.knobs) setKnobs(a.knobs); });
  const reset = () => { closeReset(); void run(() => call("reset", {}), (a) => `Removed: ${a.kitchens} kitchens, ${a.riders} riders, ${a.dishes} dishes.`, () => counts({ ok: true, kitchens: 0, kitchens_open: 0, riders: 0, riders_online: 0, dishes: 0 })); };
  const demo = (on: boolean) => run(() => call("knobs", { demo: on }), (a) => (a.knobs?.demo ? "Demo mode is on. The city stays steady and quick." : "Demo mode is off. Your old numbers are back."), (a) => { if (a.knobs) setKnobs(a.knobs); });
  const toggle = (on: boolean) => run(() => call(on ? "enable" : "disable", {}), (a) => (a.enabled ? "The city moves every minute." : "The city stands still."), (a) => counts({ ok: true, enabled: a.enabled }));
  const tick = () => run(() => call("tick", {}), tickLine, () => undefined);

  const field = (key: string, label: string, value: number, set: (n: number) => void, min: number, max: number) => (
    <View key={key} style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput style={s.input} keyboardType="number-pad" value={String(value)} onChangeText={(t) => set(clamp(t, min, max))} accessibilityLabel={label} testID={`sim-${key}`} />
    </View>
  );
  const knobField = (f: { key: Exclude<keyof Knobs, "demo">; label: string }) => field(f.key, f.label, knobs[f.key], (n) => setKnobs({ ...knobs, [f.key]: n }), 0, 100);
  const big = (label: string, onPress: () => void, ghost = false) => (
    <TouchableOpacity style={[s.btn, ghost ? s.ghost : s.fill, busy && s.off]} disabled={busy} onPress={onPress} accessibilityRole="button">
      <Text style={ghost ? s.ghostText : s.fillText}>{label}</Text>
    </TouchableOpacity>
  );
  const sw = (label: string, sub: string, value: boolean, onChange: (v: boolean) => void, id: string) => (
    <View style={s.row}>
      <View style={s.rowLabel}><Text style={s.rowTitle}>{label}</Text><Text style={s.meta}>{sub}</Text></View>
      <Switch value={value} disabled={busy || !state} onValueChange={onChange} trackColor={{ false: Palette.border, true: Palette.forestGreen }} thumbColor={Palette.white} accessibilityLabel={label} testID={id} />
    </View>
  );
  const details = (id: "kitchen" | "rider", title: string, summary: string, body: React.ReactNode) => (
    <View style={s.details}>
      <TouchableOpacity style={s.summary} onPress={() => setOpen(open === id ? null : id)} accessibilityRole="button" accessibilityState={{ expanded: open === id }} testID={`sim-${id}-scenario`}>
        <Text style={s.rowTitle}>{title}</Text><Text style={s.meta}>{summary}</Text>
      </TouchableOpacity>
      {open === id && <View style={s.form}>{body}</View>}
    </View>
  );

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} testID={testID}>
      <Text style={s.meta}>Synthetic only. Real kitchens, riders and orders never change.</Text>
      {error && <Text style={s.error} accessibilityRole="alert">{error}</Text>}
      {note && <Text style={s.note}>{note}</Text>}
      {state ? <Text style={s.counts} testID="sim-counts">{countsLine(state)}</Text> : <Text style={s.meta}>Loading the simulator</Text>}
      {sw("City moves every minute", "Riders walk, a few kitchens and dishes flip", state?.enabled === true, (v) => void toggle(v), "sim-on")}
      {sw("Demo mode", "No flips, no turned-away orders, quick kitchens and riders", knobs.demo === true, (v) => void demo(v), "sim-demo")}
      <View style={s.padY}>{big("Tick now", () => void tick(), true)}</View>

      <Text style={s.h2} accessibilityRole="header">Kitchens</Text>
      <Text style={s.meta}>{state ? groupLine(state.kitchens, state.kitchens_real) : ""}</Text>
      {details("kitchen", "Kitchen scenario", `Turns away ${knobs.reject_pct}% · sold out ${knobs.sold_out_pct}% · slow ${knobs.delay_pct}%`, (
        <>
          {KNOBS.filter((f) => f.key !== "rider_drop_pct").map(knobField)}
          {big("Save the kitchen scenario", () => void saveKnobs())}
          <Text style={s.meta}>Orders are placed by people, never by the simulator. These numbers say how often a programmed kitchen turns one away or runs slow.</Text>
        </>
      ))}
      <View style={s.padY}>{big("Seed the kitchens", () => void seedKitchens())}</View>
      <Text style={s.meta}>Ten kitchens, menus and photos. Riders stay.</Text>

      <Text style={s.h2} accessibilityRole="header">Riders</Text>
      <Text style={s.meta}>{state ? groupLine(state.riders, state.riders_real) : ""}</Text>
      {details("rider", "Rider scenario", `${form.riders_per_kitchen} per kitchen · ${form.online_pct}% online · drops out ${knobs.rider_drop_pct}%`, (
        <>
          {FIELDS.map((f) => field(f.key, f.label, form[f.key], (n) => setForm({ ...form, [f.key]: n }), f.min, f.max))}
          {KNOBS.filter((f) => f.key === "rider_drop_pct").map(knobField)}
          {big("Save the rider scenario", () => void saveKnobs())}
          <Text style={s.meta}>Riders per kitchen and the online share are used the next time you seed the riders. The drop-out number is saved with the scenario.</Text>
        </>
      ))}
      <View style={s.padY}>{big("Seed the riders", () => void seedRiders(), true)}</View>

      <Text style={s.h2} accessibilityRole="header">Start over</Text>
      <View style={s.padY}>{big("Reset the city", () => setResetting(true), true)}</View>
      <Text style={s.meta}>Reset removes the synthetic kitchens, riders and dishes. Real ones stay.</Text>

      {resetting && (
        <DangerSheet title="Reset the city?" kicker="Synthetic only · cannot be undone" sentence="Remove every synthetic kitchen, rider and dish? Real ones stay."
          facts={[["Goes", "Every synthetic kitchen, rider and dish."], ["Stays", "Real kitchens, riders and orders, and every account."]]}
          word="RESET" value={resetWord} onValue={setResetWord} confirmLabel="Reset" leaveLabel="Keep the city"
          busy={busy} onConfirm={reset} onClose={closeReset} />
      )}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Palette.cream },
  pad: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  padY: { paddingVertical: Spacing.sm },
  meta: { ...Typography.bodySmall, color: Palette.muted },
  note: { ...Typography.bodyMedium, color: Palette.ink, marginTop: Spacing.sm },
  error: { ...Typography.bodyMedium, color: Palette.error, marginTop: Spacing.sm },
  counts: { fontFamily: FontFamilies.mono, fontSize: 13, lineHeight: 20, color: Palette.ink, marginVertical: Spacing.sm },
  h2: { ...Typography.titleMedium, color: Palette.ink, marginTop: Spacing.lg, marginBottom: Spacing.xs },
  row: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Palette.border },
  rowLabel: { flex: 1, paddingRight: Spacing.md },
  rowTitle: { ...Typography.bodyMedium, color: Palette.ink },
  details: { borderWidth: 1, borderColor: Palette.border, borderRadius: Radius.sm, marginTop: Spacing.sm, backgroundColor: Palette.surface },
  summary: { padding: Spacing.md, minHeight: 56, justifyContent: "center" },
  form: { padding: Spacing.md, paddingTop: 0, gap: Spacing.md },
  field: { gap: Spacing.xs },
  fieldLabel: { ...Typography.bodySmall, color: Palette.ink },
  input: { height: 48, borderWidth: 1, borderColor: Palette.muted, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, fontFamily: FontFamilies.mono, fontSize: 16, color: Palette.ink, backgroundColor: Palette.surface },
  btn: { height: 56, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center" },
  fill: { backgroundColor: Palette.forestGreen },
  fillText: { ...Typography.bodyMedium, color: Palette.white },
  ghost: { borderWidth: 1, borderColor: Palette.forestGreen, backgroundColor: Palette.surface },
  ghostText: { ...Typography.bodyMedium, color: Palette.forestGreen },
  off: { opacity: 0.4 },
});
