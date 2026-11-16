import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { MenuItem, MENU_CATEGORIES, MenuCategory } from "@goserve/domain-models";
import { apiClient } from "@goserve/api-client";
import {
  GoDishCard,
  GoInput,
  GoFloatingCartPill,
  GoActiveOrderPill,
  GoEmptyState,
} from "@goserve/ui-components";
import { useCart } from "../state/CartContext";

const { width } = Dimensions.get("window");
const CARD_GAP = 12;
const CARD_WIDTH = (width - Spacing.md * 2 - CARD_GAP) / 2;

export interface HomeScreenProps {
  onNavigateToCart: () => void;
  onNavigateToTracking: () => void;
  onNavigateToHistory: () => void;
  onSelectCustomizableItem: (item: MenuItem) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigateToCart,
  onNavigateToTracking,
  onNavigateToHistory,
  onSelectCustomizableItem,
}) => {
  const { items: cartItems, addItem, updateQuantity, itemCount, pricing, address, activeOrder } = useCart();
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMenu();
  }, []);

  const loadMenu = async () => {
    try {
      setLoading(true);
      const items = await apiClient.getMenu();
      setMenu(items);
    } catch (err) {
      console.error("Failed to load menu", err);
    } finally {
      setLoading(false);
    }
  };

  // Filter menu
  const filteredMenu = menu.filter((dish) => {
    if (selectedCategory !== "All" && dish.category !== selectedCategory) {
      return false;
    }
    if (vegOnly && !dish.isVeg) {
      return false;
    }
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase();
      const matchName = dish.name.toLowerCase().includes(q);
      const matchHindi = dish.hindiName?.toLowerCase().includes(q);
      const matchDesc = dish.description.toLowerCase().includes(q);
      if (!matchName && !matchHindi && !matchDesc) return false;
    }
    return true;
  });

  const getItemQuantity = (dishId: string): number => {
    const found = cartItems.find((i) => i.menuItemId === dishId);
    return found ? found.quantity : 0;
  };

  const cartThumbnails = cartItems.map((i) => i.imageUrl).filter(Boolean) as string[];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Top Location Bar */}
      <View style={styles.topBar}>
        <View style={styles.locationContainer}>
          <View style={styles.deliverySlaPill}>
            <Text style={styles.slaEmoji}>⚡</Text>
            <Text style={styles.slaText}>14 MINS</Text>
          </View>
          <View style={styles.addressWrapper}>
            <Text style={styles.deliverToLabel}>DELIVERING TO</Text>
            <TouchableOpacity activeOpacity={0.8} style={styles.addressRow}>
              <Text style={styles.addressTitle} numberOfLines={1}>
                {address.streetName || "Laxmi Nagar, 110092"}
              </Text>
              <Text style={styles.addressChevron}>▾</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          onPress={onNavigateToHistory}
          style={styles.profileBtn}
          accessibilityRole="button"
          accessibilityLabel="Orders history"
        >
          <Text style={styles.profileIcon}>📋</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar + Veg Toggle */}
      <View style={styles.searchSection}>
        <GoInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          showVegToggle
          vegOnly={vegOnly}
          onVegToggle={setVegOnly}
          placeholder="Search dal, thali, paratha..."
        />
      </View>

      {/* Horizontal Category Jump Pills */}
      <View style={styles.categoryBarWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {MENU_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.categoryPill, isSelected && styles.categoryPillSelected]}
              >
                <Text
                  style={[
                    styles.categoryPillText,
                    isSelected && styles.categoryPillTextSelected,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Active Order Live Tracker Pill if an order is in progress */}
      {activeOrder && activeOrder.status !== "delivered" && activeOrder.status !== "cancelled" && (
        <View style={styles.activeOrderBannerWrapper}>
          <GoActiveOrderPill
            orderId={activeOrder.id}
            status={activeOrder.status}
            etaMinutes={12}
            itemSummary={`${activeOrder.items[0]?.name || "Meal"} + ${activeOrder.items.length - 1} more`}
            onPress={onNavigateToTracking}
          />
        </View>
      )}

      {/* 2-Column Food Grid */}
      <ScrollView
        contentContainerStyle={[
          styles.menuScrollContent,
          itemCount > 0 && { paddingBottom: 110 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {filteredMenu.length === 0 ? (
          <GoEmptyState
            emoji="🔍"
            title="No dishes found"
            description="We couldn't find meals matching your filter. Try turning off Veg Only or searching for thalis."
            actionTitle="Show All Dishes"
            onAction={() => {
              setSearchQuery("");
              setVegOnly(false);
              setSelectedCategory("All");
            }}
          />
        ) : (
          <View style={styles.gridContainer}>
            {filteredMenu.map((dish) => {
              const qty = getItemQuantity(dish.id);
              return (
                <View key={dish.id} style={{ width: CARD_WIDTH }}>
                  <GoDishCard
                    item={dish}
                    quantity={qty}
                    onIncrement={() => {
                      if (dish.isCustomizable && qty === 0) {
                        onSelectCustomizableItem(dish);
                      } else {
                        addItem(dish);
                      }
                    }}
                    onDecrement={() => updateQuantity(dish.id, -1)}
                    onPressCard={() => {
                      if (dish.isCustomizable) {
                        onSelectCustomizableItem(dish);
                      }
                    }}
                  />
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Floating Bottom Cart Pill */}
      {itemCount > 0 && (
        <GoFloatingCartPill
          itemCount={itemCount}
          totalAmount={pricing.grandTotal}
          thumbnailUrls={cartThumbnails}
          onPress={onNavigateToCart}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === "android" ? Spacing.sm : 0,
    paddingBottom: Spacing.xs,
  },
  locationContainer: {
    flex: 1,
  },
  deliverySlaPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.deepGreen,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    alignSelf: "flex-start",
    marginBottom: 4,
  },
  slaEmoji: {
    fontSize: 10,
    marginRight: 4,
  },
  slaText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "900",
    fontSize: 10,
    letterSpacing: 0.5,
  },
  addressWrapper: {
    flexDirection: "column",
  },
  deliverToLabel: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  addressTitle: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 14,
    fontWeight: "800",
    maxWidth: "85%",
  },
  addressChevron: {
    color: Palette.ink,
    fontSize: 14,
    marginLeft: 4,
  },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Palette.border,
  },
  profileIcon: {
    fontSize: 18,
  },
  searchSection: {
    paddingHorizontal: Spacing.md,
    marginVertical: Spacing.xs,
  },
  categoryBarWrapper: {
    marginVertical: Spacing.xs,
  },
  categoryScroll: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    marginRight: 8,
  },
  categoryPillSelected: {
    backgroundColor: Palette.deepGreen,
    borderColor: Palette.deepGreen,
  },
  categoryPillText: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 12,
    fontWeight: "700",
  },
  categoryPillTextSelected: {
    color: Palette.white,
  },
  activeOrderBannerWrapper: {
    paddingHorizontal: Spacing.md,
    marginVertical: 4,
  },
  menuScrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xl,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
});
