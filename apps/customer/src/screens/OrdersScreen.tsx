import React from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";

export const OrdersScreen = () => {
  const orders = [
    { id: "1", date: "12 Nov", status: "Delivered" },
    { id: "2", date: "10 Nov", status: "Delivered" },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Past Orders</Text>
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.orderCard}>
            <Text style={styles.orderId}>Order #{item.id}</Text>
            <Text style={styles.orderStatus}>{item.status}</Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Spacing.md,
    backgroundColor: Palette.cream,
  },
  title: {
    ...Typography.title,
    color: Palette.ink,
    marginBottom: Spacing.md,
  },
  orderCard: {
    padding: Spacing.md,
    backgroundColor: Palette.white,
    borderRadius: Radius.sm,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
  },
  orderId: {
    ...Typography.bodyMedium,
    fontWeight: "800",
  },
  orderStatus: {
    ...Typography.caption,
    color: Palette.deepGreen,
  },
});
