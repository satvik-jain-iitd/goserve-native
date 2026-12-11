// Frames for story 1-S20 (tomorrow's busy hours on the kitchen Today tab), drawn on the real kitchen-today state.
// Design frames only, not app code: each option is laid over the real screen, in the empty room under "Send feedback",
// with the screen's own styles (kitchenLayout), so nothing above it moves. The numbers are samples.
import React from "react";
import { View, Text } from "react-native";
import { useInk } from "@goserve/ui-components";
import { KITCHEN_PARITY as P } from "../../../../../apps/kitchen/src/parity";
import { kitchenLayout } from "../../../../../apps/kitchen/src/screens/KitchenScreen";

const TOP = 588;   // just under the "Send feedback" line of kitchen-today (412 x 915)
const HOURS = [["1 pm", "about 21", "18 to 26"], ["8 pm", "about 30", "24 to 35"]];
const BARS = [12, 20, 62, 40, 18, 15, 30, 55, 88, 45, 20];   // 11 am to 9 pm, share of the busiest hour

const Over: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const P2 = P.today;
  return (
    <View style={{ flex: 1 }}>
      <P2 />
      <View style={{ position: "absolute", top: TOP, left: 0, right: 0, paddingHorizontal: 20 }}>{children}</View>
    </View>
  );
};

const A: React.FC<{ empty?: boolean }> = ({ empty }) => {
  const { tokens } = useInk(); const s = kitchenLayout(tokens);
  return (
    <View style={s.group}>
      <Text style={s.h2}>Tomorrow's busy hours</Text>
      {empty ? <View style={s.row}><Text style={s.rowText}>No forecast yet.</Text></View> : HOURS.map(([h, n, r]) => (
        <View key={h} style={s.row}>
          <Text style={s.rowLabel}>{h}</Text>
          <View style={{ alignItems: "flex-end", paddingVertical: 8 }}>
            <Text style={s.rowText}>{n}</Text>
            <Text style={s.rowSub}>{r}</Text>
          </View>
        </View>
      ))}
    </View>
  );
};

const B: React.FC<{ empty?: boolean }> = ({ empty }) => {
  const { tokens } = useInk(); const s = kitchenLayout(tokens); const c = tokens.color;
  return (
    <View style={s.group}>
      <Text style={s.h2}>Tomorrow's orders by hour</Text>
      {empty ? <View style={s.row}><Text style={s.rowText}>No forecast yet.</Text></View> : (
        <>
          <View style={{ height: 112, flexDirection: "row", alignItems: "flex-end", gap: 6, paddingTop: 22, borderBottomWidth: 1, borderBottomColor: c.mdOutlineVariant }}>
            {BARS.map((v, i) => (
              <View key={i} style={{ flex: 1, height: `${v}%`, backgroundColor: c.mdPrimary, opacity: v >= 60 ? 1 : 0.35, borderTopLeftRadius: 3, borderTopRightRadius: 3 }}>
                {v >= 60 && <Text style={[s.rowSub, { position: "absolute", top: -20, left: -24, right: -24, textAlign: "center", color: c.mdOnSurface }]}>{v === 62 ? "1 pm ~21" : "8 pm ~30"}</Text>}
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", paddingTop: 4 }}>
            {["11 am", "4 pm", "9 pm"].map((t) => <Text key={t} style={s.rowSub}>{t}</Text>)}
          </View>
        </>
      )}
    </View>
  );
};

const C: React.FC<{ empty?: boolean }> = ({ empty }) => {
  const { tokens } = useInk(); const s = kitchenLayout(tokens);
  return (
    <View style={s.group}>
      <Text style={s.h2}>Tomorrow</Text>
      <View style={[s.kalert, { marginHorizontal: 0, marginVertical: 0 }]}>
        <Text style={s.kalertText}>{empty ? "No forecast yet." : "Busiest at 1 pm (about 21 orders) and 8 pm (about 30 orders)."}</Text>
      </View>
    </View>
  );
};

export const F1S20A: React.FC = () => <Over><A /></Over>;
export const F1S20B: React.FC = () => <Over><B /></Over>;
export const F1S20C: React.FC = () => <Over><C /></Over>;
export const F1S20AEmpty: React.FC = () => <Over><A empty /></Over>;
export const F1S20BEmpty: React.FC = () => <Over><B empty /></Over>;
export const F1S20CEmpty: React.FC = () => <Over><C empty /></Over>;
