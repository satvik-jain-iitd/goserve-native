// CR-0186, Set up this phone (web app/src/screens/SetUpPhone.tsx): what the phone must allow so no order is missed.
import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { livePush } from "@goserve/api-client";
import { deviceToken } from "@goserve/shared-utils";
import { getSetupState, keepPhone, openSetupPart, type SetupPart } from "@goserve/native-staff-alert";

const ROWS: [SetupPart, string, string][] = [
  ["alerts", "Alerts", "A new order can reach this phone."],
  ["lock", "Over the lock screen", "The order shows on a dark, locked phone."],
  ["battery", "No battery saver", "Else the phone puts GoServe to sleep."],
  ["start", "Starts by itself", "After the phone was off. Xiaomi, Realme, Vivo and Oppo ask for it."],
  ["silent", "Rings on silent too", "At the loudness of an alarm."],
];
const KEY = "gs-setup-later";
const today = () => new Date().toDateString();

type Store = { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void };

export const SetUpPhone: React.FC<{ store: Store }> = ({ store }) => {
  const [said, setSaid] = React.useState(() => getSetupState() ?? "");
  const set = Object.fromEntries(said.split(",").map((x) => x.split("=")));
  const rows = ROWS.filter(([p]) => set[p] === "0" || set[p] === "1");
  const left = rows.filter(([p]) => set[p] === "0").length;
  const [open, setOpen] = React.useState(() => left > 0 && store.getItem(KEY) !== today());
  const [busy, setBusy] = React.useState(false);
  const [note, setNote] = React.useState("Ring once sends a real message from our server.");

  // Read the phone again while the screen is up, so a change made in settings shows.
  React.useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setSaid(getSetupState() ?? ""), 1500);
    return () => clearInterval(t);
  }, [open]);

  const later = () => { store.setItem(KEY, today()); setOpen(false); };
  const ring = async () => {
    setBusy(true);
    try {
      const d = await deviceToken();
      if (d) await livePush.registerDevice(d, "kitchen", (id, key) => keepPhone(String(id), key));
      setNote((await livePush.ringTest()) ?? "Sent. This phone should ring now.");
    } catch {
      setNote("Could not ring. Tap Ring once again.");
    }
    setBusy(false);
  };

  if (!open) return null;
  return (
    <Modal visible animationType="slide" onRequestClose={later}>
      <View style={s.page} testID="kitchen-setup">
        <Text style={s.h1}>Set up this phone</Text>
        <Text style={s.sub}>Once. Then no order is missed.</Text>
        <Text style={s.count}>{left === 0 ? "Nothing is left." : left === 1 ? "One thing is left." : `${left} things are left.`}</Text>
        <ScrollView style={s.list}>
          {rows.map(([p, title, sub]) => (
            <View key={p} style={s.row}>
              <View style={s.words}>
                <Text style={s.title}>{title}</Text>
                <Text style={s.sub}>{sub}</Text>
              </View>
              {set[p] === "1" ? <Text style={s.done}>Done</Text> : (
                <Pressable accessibilityRole="button" accessibilityLabel={`Set: ${title}`} style={s.set} onPress={() => openSetupPart(p)}>
                  <Text style={s.setText}>Set</Text>
                </Pressable>
              )}
            </View>
          ))}
        </ScrollView>
        <Text style={s.sub}>{note}</Text>
        <View style={s.foot}>
          <Pressable accessibilityRole="button" style={s.ghost} onPress={later}><Text style={s.setText}>Later</Text></Pressable>
          <Pressable accessibilityRole="button" style={s.main} disabled={busy} onPress={() => void ring()}><Text style={s.setText}>{busy ? "Ringing…" : "Ring once"}</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#ffffff", paddingHorizontal: 20, paddingTop: 48, paddingBottom: 32 },
  h1: { fontSize: 26, fontWeight: "700", color: "#263528" },
  sub: { fontSize: 15, lineHeight: 21, color: "#56645a", marginTop: 3 },
  count: { fontSize: 17, fontWeight: "600", color: "#263528", marginTop: 20 },
  list: { flex: 1, marginTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderTopWidth: 1, borderTopColor: "#dde3dd" },
  words: { flex: 1 },
  title: { fontSize: 17, fontWeight: "600", color: "#263528" },
  done: { fontSize: 16, fontWeight: "700", color: "#45654e" },
  set: { backgroundColor: "#ffde59", borderRadius: 4, paddingHorizontal: 20, paddingVertical: 12 },
  setText: { fontSize: 16, fontWeight: "600", color: "#263528" },
  foot: { flexDirection: "row", gap: 12, marginTop: 16 },
  ghost: { flex: 1, alignItems: "center", paddingVertical: 14, borderWidth: 1, borderColor: "#45654e", borderRadius: 6 },
  main: { flex: 1, alignItems: "center", paddingVertical: 14, backgroundColor: "#ffde59", borderRadius: 6 },
});
