import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import {
  GoButton,
  GoDishCard,
  GoPaperSlip,
  GoQuantityStepper,
  GoStatusStamp,
  GoFloatingCartPill,
  GoActiveOrderPill,
  GoLiveTrackingWidget,
  GoInput,
  GoPriceDisplay,
} from "@goserve/ui-components";
import { MenuItem } from "@goserve/domain-models";

const SAMPLE_DISH: MenuItem = {
  id: "sb-1",
  name: "Special Shahi Paneer Thali",
  hindiName: "शाही पनीर थाली",
  category: "Daily Thalis",
  price: 219,
  strikethroughPrice: 249,
  description: "Cottage cheese cubes in rich tomato gravy with dal, 3 ghee rotis, and gulab jamun.",
  portionDetails: "Serves 1 · 650g",
  isVeg: true,
  imageUrl: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=80",
  rating: 4.9,
  ratingCount: 620,
  stockStatus: "in_stock",
  prepTimeMinutes: 7,
  isCustomizable: true,
};

export const StorybookUI: React.FC = () => {
  const [selectedStory, setSelectedStory] = useState<string>("All");
  const [stepperVal, setStepperVal] = useState(1);
  const [inputText, setInputText] = useState("");
  const [vegOnly, setVegOnly] = useState(true);

  const stories = [
    "All",
    "GoButton",
    "GoDishCard",
    "GoQuantityStepper",
    "GoPriceDisplay",
    "GoPaperSlip",
    "GoStatusStamp",
    "GoLiveTrackingWidget",
    "GoActiveOrderPill",
    "GoInput",
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Top Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>GOSERVE STORYBOOK</Text>
        <Text style={styles.headerSub}>Interactive Design System Component Catalog</Text>
      </View>

      {/* Horizontal Story Selector */}
      <View style={styles.pillBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillScroll}>
          {stories.map((s) => (
            <TouchableOpacity
              key={s}
              onPress={() => setSelectedStory(s)}
              style={[styles.pill, selectedStory === s && styles.pillActive]}
            >
              <Text style={[styles.pillText, selectedStory === s && styles.pillTextActive]}>
                {s}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* GoButton Story */}
        {(selectedStory === "All" || selectedStory === "GoButton") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GoButton Variants</Text>
            <View style={styles.rowGap}>
              <GoButton title="Primary Action" onPress={() => {}} variant="primary" size="md" />
              <GoButton title="Secondary Action" onPress={() => {}} variant="secondary" size="md" />
              <GoButton title="Outline Action" onPress={() => {}} variant="outline" size="md" />
              <GoButton title="Loading Button" onPress={() => {}} loading size="md" />
            </View>
          </View>
        )}

        {/* GoQuantityStepper Story */}
        {(selectedStory === "All" || selectedStory === "GoQuantityStepper") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GoQuantityStepper</Text>
            <View style={styles.rowGap}>
              <View style={styles.stepperRow}>
                <Text style={styles.demoLabel}>Zero State (Add):</Text>
                <GoQuantityStepper quantity={0} onIncrement={() => setStepperVal(1)} onDecrement={() => {}} />
              </View>
              <View style={styles.stepperRow}>
                <Text style={styles.demoLabel}>Active Stepper:</Text>
                <GoQuantityStepper
                  quantity={stepperVal}
                  onIncrement={() => setStepperVal((v) => v + 1)}
                  onDecrement={() => setStepperVal((v) => Math.max(0, v - 1))}
                />
              </View>
            </View>
          </View>
        )}

        {/* GoPriceDisplay Story */}
        {(selectedStory === "All" || selectedStory === "GoPriceDisplay") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GoPriceDisplay (Tabular DM Mono)</Text>
            <View style={styles.rowGap}>
              <GoPriceDisplay price={149} strikethroughPrice={189} showSavingsTag size="lg" />
              <GoPriceDisplay price={219} strikethroughPrice={249} showSavingsTag size="md" />
            </View>
          </View>
        )}

        {/* GoDishCard Story */}
        {(selectedStory === "All" || selectedStory === "GoDishCard") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GoDishCard (2-Column Food Card)</Text>
            <View style={{ width: 175 }}>
              <GoDishCard
                item={SAMPLE_DISH}
                quantity={stepperVal}
                onIncrement={() => setStepperVal((v) => v + 1)}
                onDecrement={() => setStepperVal((v) => Math.max(0, v - 1))}
              />
            </View>
          </View>
        )}

        {/* GoStatusStamp Story */}
        {(selectedStory === "All" || selectedStory === "GoStatusStamp") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GoStatusStamp (Lifecycle Indicators)</Text>
            <View style={styles.rowGap}>
              <GoStatusStamp status="preparing" />
              <GoStatusStamp status="out_for_delivery" />
              <GoStatusStamp status="arriving" />
              <GoStatusStamp status="delivered" />
            </View>
          </View>
        )}

        {/* GoPaperSlip Story */}
        {(selectedStory === "All" || selectedStory === "GoPaperSlip") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GoPaperSlip (Torn-Top Bill Docket)</Text>
            <GoPaperSlip
              items={[
                {
                  id: "i1",
                  menuItemId: "item-1",
                  name: "Classic Rajma Chawal Bowl",
                  price: 139,
                  quantity: 1,
                  isVeg: true,
                  totalItemPrice: 139,
                },
                {
                  id: "i2",
                  menuItemId: "item-6",
                  name: "Hot Gulab Jamun (2 pcs)",
                  price: 49,
                  quantity: 1,
                  isVeg: true,
                  totalItemPrice: 49,
                },
              ]}
              pricing={{
                itemTotal: 188,
                deliveryFee: 0,
                packagingFee: 15,
                platformFee: 5,
                gstAmount: 9.4,
                tipAmount: 20,
                discountAmount: 50,
                appliedCoupon: "WELCOME50",
                grandTotal: 187,
              }}
              orderNumber="GS-8921"
              orderTimestamp="Today, 2:30 PM"
            />
          </View>
        )}

        {/* GoLiveTrackingWidget Story */}
        {(selectedStory === "All" || selectedStory === "GoLiveTrackingWidget") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GoLiveTrackingWidget (Lockscreen / In-App)</Text>
            <GoLiveTrackingWidget status="out_for_delivery" etaMinutes={11} riderName="Ramesh Singh" />
          </View>
        )}

        {/* GoActiveOrderPill Story */}
        {(selectedStory === "All" || selectedStory === "GoActiveOrderPill") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GoActiveOrderPill (Persistent Tracker)</Text>
            <GoActiveOrderPill
              orderId="ord-1"
              status="preparing"
              etaMinutes={12}
              itemSummary="Rajma Chawal + 1 more"
              onPress={() => {}}
            />
          </View>
        )}

        {/* GoInput Story */}
        {(selectedStory === "All" || selectedStory === "GoInput") && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GoInput (Search with Veg Toggle)</Text>
            <GoInput
              value={inputText}
              onChangeText={setInputText}
              showVegToggle
              vegOnly={vegOnly}
              onVegToggle={setVegOnly}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  header: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Palette.cream,
  },
  headerTitle: {
    ...Typography.caption,
    fontSize: 12,
    fontWeight: "900",
    color: Palette.deepGreen,
    letterSpacing: 1.2,
  },
  headerSub: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 15,
    fontWeight: "800",
    marginTop: 2,
  },
  pillBar: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  pillScroll: {
    paddingHorizontal: Spacing.md,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  pillActive: {
    backgroundColor: Palette.deepGreen,
    borderColor: Palette.deepGreen,
  },
  pillText: {
    ...Typography.caption,
    fontSize: 12,
    fontWeight: "700",
    color: Palette.ink,
  },
  pillTextActive: {
    color: Palette.white,
  },
  content: {
    padding: Spacing.md,
    gap: 24,
    paddingBottom: 60,
  },
  section: {
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  sectionTitle: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: "900",
    color: Palette.deepGreen,
    letterSpacing: 0.8,
    marginBottom: Spacing.md,
  },
  rowGap: {
    gap: 12,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  demoLabel: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 13,
  },
});
