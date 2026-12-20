import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { ScrollCue } from "@goserve/ui-components";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";

// Ported from GoServe web origin/main app/src/screens/OpsScreen.tsx (+ helpers from lib/ops.ts, lib/kitchen.ts).
export type Decision = {
  rule_pick: string;
  chosen_pick: string;
  jev_status: string;
  jev: { pick: string; confidence: number; agrees: boolean; ms?: number } | null;
};
export type DecisionRow = { order_id: string | null; created_at: string; decision: Decision };
export type OpsOrder = { id: string; status: string };

const shortId = (id: string) => id.slice(0, 8);
const riderLabel = (id: string) => (id === "none" ? "none" : id.toUpperCase());
const WHY: Record<string, string> = {
  jev_off: "it is off",
  jev_error: "it did not answer",
  jev_bad_reply: "its reply was not usable",
  cost_cap: "the call cost too much",
};
export function suggestionText(d: Decision): string {
  if (d.rule_pick === "none") return "No rider is free.";
  const rule = riderLabel(d.rule_pick);
  const j = d.jev;
  if (j && d.jev_status === "ok") {
    const ai = `AI suggests rider ${riderLabel(j.pick)} (${Math.round(j.confidence * 100)}%).`;
    return j.agrees ? `${ai} The rule agrees.` : `${ai} The rule picked ${rule}.`;
  }
  if (j && d.jev_status === "jev_low_confidence")
    return `AI suggests rider ${riderLabel(j.pick)} (${Math.round(j.confidence * 100)}%), too unsure to use. The rule picked ${rule}.`;
  return `AI gave no suggestion (${WHY[d.jev_status] ?? "no reason given"}). The rule picked ${rule}.`;
}
export const formatMs = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export type OpsScreenProps = {
  orders: OpsOrder[];
  decisions: DecisionRow[];
  lags: number[];
  stats: { runsToday: number; lastDecideMs: number | null };
  error: string | null;
  failed: Record<string, string>;
  sample?: boolean;
};

export function OpsScreen({ orders, decisions, lags, stats, error, failed, sample }: OpsScreenProps) {
  const latest = new Map<string, DecisionRow>();
  for (const d of decisions) if (d.order_id && !latest.has(d.order_id)) latest.set(d.order_id, d);
  const rows = orders.filter((o) => o.status === "ready" || latest.has(o.id));
  const lag = median(lags);
  const line = (id: string) =>
    latest.has(id)
      ? suggestionText(latest.get(id)!.decision)
      : failed[id]
        ? `No suggestion: ${failed[id]}`
        : "Asking for a suggestion…";
  return (
    <ScrollCue testID="ops-cue">{(cue) => (
    <ScrollView {...cue} contentContainerStyle={s.wrap} testID="ops-screen">
      <Text style={s.h2}>Ops</Text>
      {error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      {rows.length === 0 && !error && <Text style={s.empty}>No ready orders yet.</Text>}
      {rows.map((o) => (
        <View key={o.id} style={s.ticket}>
          <Text style={s.strong}>Order {shortId(o.id)}</Text>
          <Text style={s.body}>{line(o.id)}</Text>
        </View>
      ))}
      <Text style={s.h3}>Numbers</Text>
      {sample && <Text style={s.note}>Sample numbers (offline demo).</Text>}
      <Text style={s.dt}>Order to this screen</Text>
      <Text style={s.dd} testID="metric-lag">{lag === null ? "No live order seen yet." : formatMs(lag)}</Text>
      <Text style={s.dt}>Decision time</Text>
      <Text style={s.dd} testID="metric-decision">{stats.lastDecideMs === null ? "No decision yet." : formatMs(stats.lastDecideMs)}</Text>
      <Text style={s.dt}>Runs today (this demo)</Text>
      <Text style={s.dd} testID="metric-runs">{stats.runsToday}</Text>
    </ScrollView>
    )}</ScrollCue>
  );
}

/** H2: a live build. Web's numbers come from the n8n decide runs, which the native apps do not use, so: one plain line. */
export function OpsNoNumbers() {
  return (
    <ScrollCue testID="ops-cue">{(cue) => (
    <ScrollView {...cue} contentContainerStyle={s.wrap} testID="ops-screen">
      <Text style={s.h2}>Ops</Text>
      <Text style={s.empty} testID="ops-no-numbers">No numbers yet.</Text>
    </ScrollView>
    )}</ScrollCue>
  );
}

const P = Palette as any;
const S = Spacing as any;
const F = FontFamilies as any;
const s = StyleSheet.create({
  wrap: { padding: S.md ?? 16, backgroundColor: P.background ?? P.white },
  h2: { fontFamily: F.bold, fontSize: 22, color: P.text ?? P.ink, marginBottom: S.md ?? 16 },
  h3: { fontFamily: F.bold, fontSize: 18, color: P.text ?? P.ink, marginTop: S.lg ?? 24, marginBottom: S.sm ?? 8 },
  error: { color: P.error ?? P.danger, marginBottom: S.sm ?? 8 },
  empty: { color: P.textSecondary ?? P.muted, marginVertical: S.md ?? 16 },
  ticket: { borderWidth: 1, borderColor: P.border ?? P.line, borderRadius: (Radius as any).sm ?? 6, padding: S.md ?? 12, marginBottom: S.sm ?? 8 },
  strong: { fontFamily: F.bold, color: P.text ?? P.ink },
  body: { fontFamily: F.regular, color: P.text ?? P.ink, marginTop: 4 },
  note: { color: P.textSecondary ?? P.muted, marginBottom: S.sm ?? 8 },
  dt: { fontFamily: F.bold, color: P.textSecondary ?? P.muted, marginTop: S.sm ?? 8 },
  dd: { fontFamily: F.regular, color: P.text ?? P.ink, fontSize: 16 },
});

export default OpsScreen;
