// Port of web HealthScreen (story #54): OK or FAIL for Supabase, n8n and Jev. Data via props.
import React, { useCallback, useEffect, useState } from "react";
import { server, serverFetch } from "@goserve/api-client";
import { checkSupabase } from "../lib/health";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { ScrollCue } from "@goserve/ui-components";
import { Palette } from "@goserve/design-system";

export interface Check {
  name: string;
  ok: boolean;
  ms: number | null;
  note?: string;
}

export interface HealthScreenProps {
  checks: Check[] | null; // null = still checking
  onRunAgain?: () => void;
  testID?: string;
}

const formatMs = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);

export const HealthScreen: React.FC<HealthScreenProps> = ({ checks, onRunAgain, testID = "health-screen" }) => (
  <ScrollCue testID="health-cue">{(cue) => (
  <ScrollView {...cue} testID={testID} contentContainerStyle={styles.shell}>
    <Text style={styles.h1}>GoServe</Text>
    <Text style={styles.h2}>Health</Text>
    {!checks && <Text accessibilityRole="text">Checking…</Text>}
    {checks && (
      <>
        <Text style={styles.strong}>{checks.every((c) => c.ok) ? "All green" : "Something failed"}</Text>
        {checks.map((c) => (
          <View key={c.name} style={styles.ticket} testID={`check-${c.name}`}>
            <View style={styles.head}>
              <Text style={styles.strong}>{c.name}</Text>
              <Text style={[styles.badge, { backgroundColor: c.ok ? Palette.forestGreen : Palette.errorFill }]}>
                {c.ok ? "OK" : "FAIL"}
              </Text>
            </View>
            <Text style={styles.note}>
              {c.ms === null ? "No time" : formatMs(c.ms)}
              {c.note ? ` · ${c.note}` : ""}
            </Text>
          </View>
        ))}
      </>
    )}
    <TouchableOpacity
      accessibilityRole="button"
      disabled={!checks}
      onPress={onRunAgain}
      style={[styles.btn, !checks && { opacity: 0.5 }]}
    >
      <Text style={styles.btnText}>Run again</Text>
    </TouchableOpacity>
  </ScrollView>
  )}</ScrollCue>
);

const styles = StyleSheet.create({
  shell: { padding: 16, gap: 12, backgroundColor: Palette.cream },
  h1: { fontSize: 24, fontWeight: "700" },
  h2: { fontSize: 18, fontWeight: "600" },
  strong: { fontWeight: "700" },
  ticket: { borderWidth: 1, borderColor: Palette.borderMuted, borderRadius: 6, padding: 12, gap: 4 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  badge: { color: "#FFFFFF", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: "hidden", fontWeight: "700" },
  note: { color: Palette.textMuted },
  btn: { backgroundColor: Palette.forestGreen, borderRadius: 6, padding: 14, alignItems: "center" },
  btnText: { color: "#FFFFFF", fontWeight: "700" },
});

/** H1: a live build runs web's checks against the test server (lib/health.ts); Run again checks once more. */
export const LiveHealth: React.FC<{ check?: () => Promise<Check[]> }> = ({ check }) => {
  const [checks, setChecks] = useState<Check[] | null>(null);
  const run = useCallback(async () => {
    setChecks(null);
    const s = server();
    setChecks(check ? await check() : [await checkSupabase((u, i) => serverFetch(u, i), s.url, s.key)]);
  }, [check]);
  useEffect(() => { void run(); }, [run]);
  return <HealthScreen checks={checks} onRunAgain={() => void run()} />;
};

export default HealthScreen;
