import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { MenuItem, StockStatus } from "@goserve/domain-models";
import { apiClient } from "@goserve/api-client";

// Web VegMark: a green mark for veg, a red one for non-veg. Every mark was green before, also on chicken.
const VegMark: React.FC<{ veg: boolean }> = ({ veg }) => (
  <View style={styles.vegMarkContainer} accessibilityLabel={veg ? "Veg" : "Non-veg"}>
    <View style={[styles.vegMarkSquare, !veg && { borderColor: Palette.error }]}>
      <View style={[styles.vegMarkCircle, !veg && { backgroundColor: Palette.error }]} />
    </View>
  </View>
);

export interface KitchenToolsProps {
  kitchenId: string;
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
  testID = "kitchen-tools",
}) => {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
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
    loadMenu();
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={Palette.forestGreen} />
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
    <View style={styles.container} testID={testID}>
      {Object.entries(groups).map(([cat, dishes]) => (
        <View key={cat} style={styles.groupSection}>
          <Text style={styles.groupTitle}>{cat}</Text>
          {dishes.map((d) => {
            const isSoldOut = d.stockStatus === "sold_out";
            const isBusy = busyId === d.id;

            return (
              <View key={d.id} style={styles.dishRow}>
                <View style={styles.dishInfo}>
                  <VegMark veg={d.isVeg !== false} />
                  <Text style={styles.dishName}>{d.name}</Text>
                  {isSoldOut ? (
                    <View style={styles.soldOutTag}>
                      <Text style={styles.soldOutText}>Sold out</Text>
                    </View>
                  ) : null}
                </View>

                <TouchableOpacity
                  style={[
                    styles.stockButton,
                    isSoldOut && styles.stockButtonRestock,
                  ]}
                  onPress={() => handleToggleStock(d)}
                  disabled={isBusy}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isSoldOut
                      ? `Put ${d.name} back in stock`
                      : `Mark ${d.name} sold out`
                  }
                >
                  <Text
                    style={[
                      styles.stockButtonText,
                      isSoldOut && styles.stockButtonTextRestock,
                    ]}
                  >
                    {isSoldOut ? "Back in stock" : "Sold out"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  loadingContainer: {
    padding: Spacing.lg,
    alignItems: "center",
  },
  groupSection: {
    marginBottom: Spacing.md,
  },
  groupTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 16,
    fontWeight: "700",
    color: Palette.ink,
    marginBottom: 8,
    marginTop: 4,
  },
  dishRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E6DC",
  },
  dishInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 8,
    paddingRight: 8,
  },
  vegMarkContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  vegMarkSquare: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
    borderColor: "#15803D",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 2,
  },
  vegMarkCircle: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#15803D",
  },
  dishName: {
    fontFamily: FontFamilies.display,
    fontSize: 14,
    fontWeight: "600",
    color: Palette.ink,
    flexShrink: 1,
  },
  soldOutTag: {
    backgroundColor: "#FDF2F2",
    borderWidth: 1,
    borderColor: "#F87171",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
  },
  soldOutText: {
    fontFamily: FontFamilies.mono,
    fontSize: 10,
    fontWeight: "700",
    color: "#B91C1C",
  },
  stockButton: {
    borderWidth: 1.5,
    borderColor: "#BA1A1A",
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  stockButtonRestock: {
    borderColor: Palette.forestGreen,
    backgroundColor: "rgba(69, 101, 78, 0.08)",
  },
  stockButtonText: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    fontWeight: "700",
    color: "#BA1A1A",
  },
  stockButtonTextRestock: {
    color: Palette.forestGreen,
  },
});
