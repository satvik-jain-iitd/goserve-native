import React, { useState, useEffect } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { InkSmallButton, InkVegMark, inkType, useInk, type InkTokens } from "@goserve/ui-components";
import { MenuItem, StockStatus } from "@goserve/domain-models";
import { apiClient } from "@goserve/api-client";

export interface KitchenToolsProps {
  kitchenId: string;
  /** Dishes known already (a preview or a test): shown at once, no load. */
  initialItems?: MenuItem[];
  testID?: string;
}

/**
 * KitchenTools (DishList): 1:1 Canonical 86-Inventory Kitchen Stock Management
 * Source: origin/main:app/src/screens/KitchenTools.tsx (Board K6)
 * - Renders dishes grouped by category
 * - Live "Sold out" / "Back in stock" toggle
 * - Broadcasts real-time stock status to Customer menu
 */
export const KitchenTools: React.FC<KitchenToolsProps> = ({
  kitchenId,
  initialItems,
  testID = "kitchen-tools",
}) => {
  const [items, setItems] = useState<MenuItem[]>(initialItems ?? []);
  const [loading, setLoading] = useState(!initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadMenu = async () => {
    try {
      const menu = await apiClient.getMenu();
      setItems(menu);
    } catch (err) {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialItems) loadMenu();
  }, [kitchenId]);

  const handleToggleStock = async (item: MenuItem) => {
    setBusyId(item.id);
    const newStock: StockStatus = item.stockStatus === "in_stock" ? "sold_out" : "in_stock";

    // Show it at once, then save. The save tells every screen ("menu:updated").
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, stockStatus: newStock } : i))
    );
    try {
      await apiClient.setDishStock(item.id, newStock);
    } catch {
      // Not saved: put the row back so the screen never shows a state the kitchen does not have.
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, stockStatus: item.stockStatus } : i))
      );
    } finally {
      setBusyId(null);
    }
  };

  const { tokens } = useInk();
  const st = toolsLayout(tokens);
  if (loading) {
    return (
      <View style={st.loading}>
        <ActivityIndicator size="small" color={tokens.color.mdPrimary} />
      </View>
    );
  }

  // Group dishes by category matching origin/main
  const groups = items.reduce<Record<string, MenuItem[]>>((acc, item) => {
    const cat = item.category || "Dishes";
    (acc[cat] ??= []).push(item);
    return acc;
  }, {});

  return (
    <View testID={testID}>
      {Object.entries(groups).map(([cat, dishes]) => (
        <View key={cat} style={st.group} accessibilityLabel={cat}>
          <Text style={st.groupHead} accessibilityRole="header">{cat}</Text>
          {dishes.map((d) => {
            const isSoldOut = d.stockStatus === "sold_out";
            return (
              <View key={d.id} style={st.row}>
                <View style={st.dish}>
                  <InkVegMark veg={d.isVeg !== false} color={{ veg: tokens.color.veg, nonveg: tokens.color.nonveg, grey: tokens.color.textMuted }} />
                  <Text style={st.name}>{d.name}</Text>
                  {isSoldOut ? <View style={st.soldTag}><Text style={st.soldTagText}>Sold out</Text></View> : null}
                </View>
                <InkSmallButton ghost small label={isSoldOut ? "Back in stock" : "Sold out"} disabled={busyId === d.id} onPress={() => handleToggleStock(d)}
                  accessibilityLabel={isSoldOut ? `Put ${d.name} back in stock` : `Mark ${d.name} sold out`} />
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
};

/** Web's Today dish list (ui.css 163, 427 to 430, 134): a group per category, 16 above; rows 52 high plus the line under (content-box, so 53). */
export const toolsLayout = ({ color }: InkTokens) =>
  ({
    loading: { paddingVertical: 24, alignItems: "center" },
    group: { paddingTop: 16 },
    groupHead: { marginBottom: 8, ...inkType("mono", 700, 12, 17.4), color: color.textMuted },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 53, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    dish: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
    name: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    // .ui-tag.error: a red 1.5 outline, Bricolage 800 12
    soldTag: { borderWidth: 1.5, borderColor: color.mdError, paddingVertical: 1.5, paddingHorizontal: 6.5 },
    soldTagText: { ...inkType("display", 800, 12, 15.6), letterSpacing: 0.72, color: color.mdError },
  }) as const;
