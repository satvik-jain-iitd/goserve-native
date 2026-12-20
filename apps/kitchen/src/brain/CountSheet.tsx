// 6-S23: the count sheet. QA's pick (owner delegated, 12 Dec): one CountRow per dish of today, sold dishes first,
// "Save count" the main button at the bottom with no number in it (rule 33). A row with a problem stops the save.
// The save is a prop (6-S17 saveWasteCount behind it), so the sheet needs no server.
import React, { useState } from "react";
import { ScrollView, Text } from "react-native";
import { InkSheet, InkSheetButton, InkSheetHead, ScrollCue, sheetLayout, useInk } from "@goserve/ui-components";
import { wasteLatestLines, wasteLineProblem, type IstDay, type WasteFate, type WasteLine } from "@goserve/brain";
import { CountRow } from "./CountRow";

type Dish = { id: string; name: string };
type Value = { cooked: string; left: string; went: WasteFate | null };
type Values = Record<string, Value>;

/** Sold dishes first, most sold first, then by name. */
export const countOrder = (dishes: readonly Dish[], sold: Record<string, number>): Dish[] =>
  [...dishes].sort((a, b) => (sold[b.id] ?? 0) - (sold[a.id] ?? 0) || a.name.localeCompare(b.name));

/** The fields as the last count left them (the latest line of each dish), else empty. */
export function valuesOf(dishes: readonly Dish[], last: readonly WasteLine[] | null): Values {
  const latest = new Map(wasteLatestLines(last ?? []).map((l) => [l.dishId, l]));
  return Object.fromEntries(dishes.map((d) => {
    const l = latest.get(d.id);
    return [d.id, l ? { cooked: String(l.cooked), left: String(l.left), went: l.went } : { cooked: "", left: "", went: null }];
  }));
}

/** Checks every filled row; only with no problem does it call onSave, once, with the filled rows. */
export async function saveCount(
  a: { kitchenId: string; day: IstDay; dishes: readonly Dish[]; values: Values; carried: Record<string, number> },
  onSave: (lines: WasteLine[]) => Promise<number | null>,
): Promise<{ problems: Record<string, string>; said: string | null }> {
  const lines: WasteLine[] = [];
  const problems: Record<string, string> = {};
  for (const d of a.dishes) {
    const v = a.values[d.id];
    if (!v || (v.cooked === "" && v.left === "")) continue;
    const line: WasteLine = { kitchenId: a.kitchenId, day: a.day, slot: "day", dishId: d.id, dishName: d.name, cooked: Number(v.cooked || 0), left: Number(v.left || 0), went: Number(v.left) > 0 ? v.went : null };
    const p = wasteLineProblem(line, a.carried[d.id] ?? 0);
    if (p) problems[d.id] = p; else lines.push(line);
  }
  if (Object.keys(problems).length) return { problems, said: null };
  const n = await onSave(lines);
  return { problems, said: n === null ? "Could not save. Try again." : `Saved ${n} ${n === 1 ? "dish" : "dishes"}` };
}

export interface CountSheetProps {
  kitchenId: string;
  day: IstDay;
  dishes: { id: string; name: string }[];
  sold: Record<string, number>;
  last: WasteLine[] | null;
  carried: Record<string, number>;
  onSave(lines: WasteLine[]): Promise<number | null>;
  onClose: () => void;
  /** Tests and previews: the fields and problems it opens with. */
  start?: { values?: Values; problems?: Record<string, string> };
}

export const CountSheet: React.FC<CountSheetProps> = ({ kitchenId, day, dishes, sold, last, carried, onSave, onClose, start }) => {
  const { tokens } = useInk();
  const order = countOrder(dishes, sold);
  const [values, setValues] = useState<Values>(() => start?.values ?? valuesOf(dishes, last));
  const [problems, setProblems] = useState<Record<string, string>>(start?.problems ?? {});
  const [said, setSaid] = useState<string | null>(null);
  const save = async () => {
    const r = await saveCount({ kitchenId, day, dishes: order, values, carried }, onSave);
    setProblems(r.problems); setSaid(r.said);
  };
  return (
    <InkSheet label="Count of the day" onClose={onClose} testID="count-sheet">
      <InkSheetHead title="Count of the day" onClose={onClose} />
      {/* CR-0024: a sheet's cue lives in the sheet; the rows meet the sheet's own card colour */}
      <ScrollCue testID="count-cue" meets={tokens.color.card} style={{ flex: 0, flexShrink: 1 }}>{(cue) => (
      <ScrollView {...cue}>
        {order.map((d) => (
          <CountRow key={d.id} dishName={d.name} carriedIn={carried[d.id] ?? 0} {...values[d.id]} problem={problems[d.id] ?? null}
            onChange={(v) => { setValues((all) => ({ ...all, [d.id]: v })); setSaid(null); }} />
        ))}
      </ScrollView>
      )}</ScrollCue>
      <InkSheetButton label="Save count" onPress={() => void save()} testID="count-save" />
      <Text style={sheetLayout(tokens).note}>{said ?? ""}</Text>
    </InkSheet>
  );
};
