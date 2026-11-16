import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Switch, StyleSheet, TouchableOpacity } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { MenuItem } from "@goserve/domain-models";
import { apiClient } from "@goserve/api-client";
import { GoBottomSheet } from "@goserve/ui-components";

export interface Inventory86ModalProps {
  visible: boolean;
  onClose: () => void;
}

export const Inventory86Modal: React.FC<Inventory86ModalProps> = ({ visible, onClose }) => {
  const [menu, setMenu] = useState<MenuItem[]>([]);

  useEffect(() => {
    if (visible) {
      loadMenu();
    }
  }, [visible]);

  const loadMenu = async () => {
    const items = await apiClient.getMenu();
    setMenu(items);
  };

  const handleToggle = async (dish: MenuItem) => {
    const newStatus = dish.stockStatus === "in_stock" ? "sold_out" : "in_stock";
    await apiClient.setDishStock(dish.id, newStatus);
    setMenu((prev) =>
      prev.map((d) => (d.id === dish.id ? { ...d, stockStatus: newStatus } : d))
    );
  };

  return (
    <GoBottomSheet
      visible={visible}
      onClose={onClose}
      title="Kitchen 86 / Stock Inventory"
      subtitle="Instantly hide sold-out dishes from customer app"
    >
      <ScrollView style={styles.scrollList} showsVerticalScrollIndicator={false}>
        {menu.map((dish) => {
          const isAvailable = dish.stockStatus === "in_stock";
          return (
            <View key={dish.id} style={styles.dishRow}>
              <View style={styles.dishInfo}>
                <Text style={styles.dishName}>{dish.name}</Text>
                <Text style={styles.dishCategory}>{dish.category}</Text>
              </View>

              <View style={styles.switchWrapper}>
                <Text style={[styles.statusText, isAvailable ? styles.inStock : styles.soldOut]}>
                  {isAvailable ? "IN STOCK" : "86'D / SOLD OUT"}
                </Text>
                <Switch
                  value={isAvailable}
                  onValueChange={() => handleToggle(dish)}
                  trackColor={{ false: Palette.error, true: Palette.deepGreen }}
                  thumbColor={Palette.white}
                />
              </View>
            </View>
          );
        })}
      </ScrollView>
    </GoBottomSheet>
  );
};

const styles = StyleSheet.create({
  scrollList: {
    maxHeight: 460,
  },
  dishRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  dishInfo: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  dishName: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  dishCategory: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    marginTop: 2,
  },
  switchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  inStock: {
    color: Palette.deepGreen,
  },
  soldOut: {
    color: Palette.error,
  },
});
