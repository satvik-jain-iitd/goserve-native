// 6-S22: one dish row of the count sheet. QA's pick (owner delegated, 12 Dec): the dish, then Cooked and Left side by
// side; when something is left, the four places it went as full-width rows (4 options, rule 4); a problem under the row.
import React from "react";
import { Text, View, type ViewStyle } from "react-native";
import { InkField, InkInput, InkPayRow, formLayout, useInk } from "@goserve/ui-components";
import type { WasteFate } from "@goserve/brain";
import { kitchenLayout } from "../screens/KitchenScreen";

export const FATE_WORDS: Readonly<Record<WasteFate, string>> = Object.freeze({
  thrown: "Thrown away", staff_meal: "Staff ate it", given_away: "Given away", kept: "Kept for tomorrow",
});

type CountValue = { cooked: string; left: string; went: WasteFate | null };
export interface CountRowProps extends CountValue { dishName: string; carriedIn: number; onChange(v: CountValue): void; problem: string | null }

export const CountRow: React.FC<CountRowProps> = ({ dishName, carriedIn, cooked, left, went, onChange, problem }) => {
  const { tokens } = useInk();
  const s = kitchenLayout(tokens);
  const f = formLayout(tokens);
  const set = (v: Partial<CountValue>) => onChange({ cooked, left, went, ...v });
  const num = (label: string, value: string, key: "cooked" | "left") => (
    <View style={{ flex: 1 }}>
      <InkField label={label}>
        <InkInput mono plain keyboardType="number-pad" accessibilityLabel={`${label} ${dishName}`} value={value} onChangeText={(t: string) => set({ [key]: t.replace(/\D/g, "") })} testID={`${key}-${dishName}`} />
      </InkField>
    </View>
  );
  return (
    <View style={[s.group, { gap: 8, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: tokens.color.mdOutlineVariant }]}>
      <View style={s.label}>
        <Text style={s.rowLabel}>{dishName}</Text>
        {carriedIn > 0 ? <Text style={s.rowSub}>Kept from yesterday: {carriedIn}</Text> : null}
      </View>
      <View style={{ flexDirection: "row", gap: 12 }}>{num("Cooked", cooked, "cooked")}{num("Left", left, "left")}</View>
      {Number(left) > 0 ? (
        <View style={f.pay as ViewStyle} accessibilityRole="radiogroup" accessibilityLabel="Where did it go?">
          <Text style={f.legend}>Where did it go?</Text>
          {(Object.keys(FATE_WORDS) as WasteFate[]).map((k) => (
            <InkPayRow key={k} label={FATE_WORDS[k]} on={went === k} onPick={() => set({ went: k })} testID={`went-${k}`} />
          ))}
        </View>
      ) : null}
      {problem ? <Text accessibilityRole="alert" style={f.error}>{problem}</Text> : null}
    </View>
  );
};
