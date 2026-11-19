import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { formatRupees } from "@goserve/shared-utils";

export interface AdminNumbersProps {
  testID?: string;
}

export const AdminNumbers: React.FC<AdminNumbersProps> = ({
  testID = "admin-numbers",
}) => {
  const [numbers] = useState({
    orders: 42,
    delivered: 38,
    cancelled: 2,
    cashPaise: 968000, // ₹9,680
    gmvPaise: 1145000, // ₹11,450
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentInner} testID={testID}>
      {/* Today Foot Summary */}
      <View style={styles.todayHead}>
        <Text style={styles.todayHeadText}>
          Today: {numbers.orders} orders · {numbers.delivered} delivered · {numbers.cancelled} cancelled
        </Text>
      </View>

      {/* Tiles */}
      <View style={styles.statsGrid}>
        <View style={styles.statTile}>
          <Text style={styles.statKey}>Cash today</Text>
          <Text style={styles.statVal}>{formatRupees(numbers.cashPaise)}</Text>
        </View>

        <View style={styles.statTile}>
          <Text style={styles.statKey}>Total GMV</Text>
          <Text style={styles.statVal}>{formatRupees(numbers.gmvPaise)}</Text>
        </View>

        <View style={styles.statTile}>
          <Text style={styles.statKey}>Success Rate</Text>
          <Text style={styles.statVal}>
            {((numbers.delivered / numbers.orders) * 100).toFixed(0)}%
          </Text>
        </View>

        <View style={styles.statTile}>
          <Text style={styles.statKey}>Avg SLA</Text>
          <Text style={styles.statVal}>12.4m</Text>
        </View>
      </View>

      {/* Settings Row (Board A9: Swap discount setting) */}
      <View style={styles.settingCard}>
        <Text style={styles.settingTitle}>Sold-out swap discount</Text>
        <Text style={styles.settingSub}>% off new item, paid by GoServe · currently 15%</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.night.background,
  },
  contentInner: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  todayHead: {
    paddingVertical: Spacing.sm,
  },
  todayHeadText: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    color: Palette.cream,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  statTile: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.borderMuted,
  },
  statKey: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    color: Palette.textMuted,
    marginBottom: 4,
  },
  statVal: {
    fontFamily: FontFamilies.mono,
    fontSize: 22,
    fontWeight: "800",
    color: Palette.forestGreen,
  },
  settingCard: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.sm,
    padding: Spacing.lg,
    marginTop: Spacing.lg,
  },
  settingTitle: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 16,
    color: Palette.forestGreen,
    marginBottom: 2,
  },
  settingSub: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    color: Palette.textMuted,
  },
});
