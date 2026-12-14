// 10-S18: tomorrow's buy list on the kitchen Today tab. QA's pick (owner delegated, 12 Dec): rows grouped by vendor,
// the vendor as the group title, the item left and the amount right; "Count ghee" with no amount ends its group.
// Same styles as the rest of Today (kitchenLayout).
import React from "react";
import { View, Text } from "react-native";
import { useInk } from "@goserve/ui-components";
import type { BuyListChose, BuyListLine, VendorPick } from "@goserve/brain";
import { kitchenLayout } from "../screens/KitchenScreen";

export type BuyListPartRow = { item: string; amount: string; vendor: string | null } | { item: string; countIt: true; vendor: string | null };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const big = (n: number, unit: string) => `${Number((n / 1000).toFixed(2))} ${unit}`;
const amountOf = (l: BuyListLine) => (l.baseUnit === "g" ? big(l.buyBase, "kg") : l.baseUnit === "ml" ? big(l.buyBase, "l") : `${l.buyBase} pc`);
const vendorOf = (vendors: Record<string, Pick<VendorPick, "vendor">>, item: string) => vendors[item]?.vendor ?? null;

/** null (no read): null. Lines first, then the items to count first. */
export function buyListRows(chose: BuyListChose | null, vendors: Record<string, Pick<VendorPick, "vendor">>): BuyListPartRow[] | null {
  if (!chose) return null;
  return [
    ...chose.lines.map((l) => ({ item: cap(l.item), amount: amountOf(l), vendor: vendorOf(vendors, l.item) })),
    ...chose.needsCount.map((item) => ({ item: cap(item), countIt: true as const, vendor: vendorOf(vendors, item) })),
  ];
}

/** null draws nothing; no rows: "Nothing to buy." Groups in the order their vendor first shows; count rows end their group. */
export const BuyListPart: React.FC<{ rows: BuyListPartRow[] | null }> = ({ rows }) => {
  const { tokens } = useInk();
  const s = kitchenLayout(tokens);
  if (!rows) return null;
  if (rows.length === 0) return (
    <View style={s.group}>
      <Text style={s.h2} accessibilityRole="header">Tomorrow's buy list</Text>
      <View style={s.row}><Text style={s.rowText}>Nothing to buy.</Text></View>
    </View>
  );
  const groups = new Map<string | null, BuyListPartRow[]>();
  for (const r of rows) groups.set(r.vendor, [...(groups.get(r.vendor) ?? []), r]);
  return (
    <>
      {[...groups].map(([vendor, list]) => (
        <View key={vendor ?? ""} style={s.group}>
          <Text style={s.h2} accessibilityRole="header">{vendor ? `Buy from ${vendor}` : "No vendor yet"}</Text>
          {[...list.filter((r) => !("countIt" in r)), ...list.filter((r) => "countIt" in r)].map((r) => (
            <View key={r.item} style={s.row}>
              {"countIt" in r ? <Text style={s.rowText}>Count {r.item.toLowerCase()}</Text> : <><Text style={s.rowLabel}>{r.item}</Text><Text style={[s.rowText, { textAlign: "right" }]}>{r.amount}</Text></>}
            </View>
          ))}
        </View>
      ))}
    </>
  );
};
