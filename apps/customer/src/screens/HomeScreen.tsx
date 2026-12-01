import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
  Image,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { MenuItem, MENU_CATEGORIES, MenuCategory } from "@goserve/domain-models";
import { apiClient, realtimeBus } from "@goserve/api-client";
import {
  GoDishCard,
  GoInput,
  GoFloatingCartPill,
  GoActiveOrderPill,
  GoEmptyState,
  GoIcon,
} from "@goserve/ui-components";
import { useCart } from "../state/CartContext";

const { width } = Dimensions.get("window");
const CARD_GAP = 12;
const CARD_WIDTH = (width - Spacing.md * 2 - CARD_GAP) / 2;

export interface CategoryMeta {
  label: string;
  imageUrl?: string;
  renderIcon?: (color: string) => React.ReactNode;
}

export const CATEGORY_METADATA: Record<string, CategoryMeta> = {
  All: {
    label: "All",
    renderIcon: (color) => <GoIcon.Sparkle size={14} color={color} />,
  },
  "Daily Thalis": {
    label: "Thali",
    renderIcon: (color) => <GoIcon.ThaliPlate size={14} color={color} />,
    imageUrl: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=120&q=80",
  },
  "Breads & Rotis": {
    label: "Roti & Breads",
    renderIcon: (color) => <GoIcon.RotiBread size={14} color={color} />,
    imageUrl: "https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=120&q=80",
  },
  "Home-Style Sabzis": {
    label: "Subzi & Dal",
    renderIcon: (color) => <GoIcon.CurryBowl size={14} color={color} />,
    imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=120&q=80",
  },
  "Mini Meals": {
    label: "Mains",
    renderIcon: (color) => <GoIcon.ThaliPlate size={14} color={color} />,
    imageUrl: "https://images.unsplash.com/photo-1668236534990-73c4ed23043c?w=120&q=80",
  },
  "Dals & Rice": {
    label: "Dal & Chawal",
    renderIcon: (color) => <GoIcon.CurryBowl size={14} color={color} />,
    imageUrl: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=120&q=80",
  },
  "Sides & Chutneys": {
    label: "Sides",
    renderIcon: (color) => <GoIcon.SaladBowl size={14} color={color} />,
  },
  "Drinks & Snacks": {
    label: "Drinks",
    renderIcon: (color) => <GoIcon.CurryBowl size={14} color={color} />,
  },
};

export interface HomeScreenProps {
  onNavigateToCart: () => void;
  onNavigateToTracking: () => void;
  onNavigateToHistory: () => void;
  onNavigateToAccount: () => void;
  onOpenAreaModal: () => void;
  onSelectCustomizableItem: (item: MenuItem) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigateToCart,
  onNavigateToTracking,
  onNavigateToHistory,
  onNavigateToAccount,
  onOpenAreaModal,
  onSelectCustomizableItem,
}) => {
  const insets = useSafeAreaInsets();
  const {
    items: cartItems,
    addItem,
    updateQuantity,
    itemCount,
    pricing,
    address,
    activeOrder,
  } = useCart();

  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMenu();
    // The kitchen marks a dish sold out: the open menu shows it at once.
    return realtimeBus.subscribe<MenuItem[]>("menu:updated", (items) => setMenu([...items]));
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

  const cartThumbnails = cartItems
    .map((i) => i.imageUrl)
    .filter(Boolean) as string[];

  // Dynamic Island-safe top padding: generous clearance below clock, notch & call banners
  const topPadding = Math.max(insets.top, 54) + 12;

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Top Header: Brand Row + Compact Address Tap (Static, zero load animation) */}
      <View
        style={[
          styles.topBar,
          {
            paddingTop: topPadding,
          },
        ]}
      >
        {/* Row 1: Brand Name + Profile */}
        <View style={styles.topRow}>
          {/* GoServe Wordmark */}
          <Text style={styles.brandWordmark}>GoServe</Text>

          {/* Right cluster: ETA badge + Profile */}
          <View style={styles.headerRightCluster}>
            <View style={styles.slaBadge}>
              <GoIcon.Lightning size={10} color="#F59E0B" style={styles.slaLightning} />
              <Text style={styles.slaBadgeText}>14 MINS</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onNavigateToAccount}
              style={styles.profileBtn}
              accessibilityRole="button"
              accessibilityLabel="Account and profile"
            >
              <GoIcon.User size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Row 2: Compact Address Tap Area */}
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.addressBar}
          onPress={onOpenAreaModal}
          accessibilityRole="button"
          accessibilityLabel={`Deliver to ${address.streetName || "Boring Road Crossing, Patna 800001"}`}
        >
          <GoIcon.Pin size={15} color={Palette.forestGreen} />
          <Text style={styles.addressBarLabel} numberOfLines={1}>
            {address.streetName || "Boring Road Crossing, Patna 800001"}
          </Text>
          <GoIcon.ChevronDown size={13} color={Palette.forestGreen} />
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

      {/* Hub Speed Subhead (Canonical Web ui-greet parity) */}
      <View style={styles.greetBar}>
        <View style={styles.greetContent}>
          <GoIcon.Lightning size={13} color="#D97706" style={{ marginRight: 5 }} />
          <Text style={styles.greetSpeed}>14 mins</Text>
          <Text style={styles.greetDot}> · </Text>
          <Text style={styles.greetHub}>Patna Central Hub</Text>
        </View>
      </View>

      {/* Category Pills */}
      <View style={styles.categoryBarWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {MENU_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            const meta = CATEGORY_METADATA[cat] || { label: cat };
            return (
              <TouchableOpacity
                key={cat}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.categoryPill,
                  isSelected && styles.categoryPillSelected,
                ]}
                testID={`category-pill-${cat}`}
              >
                {meta.imageUrl ? (
                  <Image source={{ uri: meta.imageUrl }} style={styles.categoryImage} />
                ) : meta.renderIcon ? (
                  <View style={{ marginRight: 5 }}>
                    {meta.renderIcon(isSelected ? Palette.white : Palette.forestGreen)}
                  </View>
                ) : null}
                <Text
                  style={[
                    styles.categoryPillText,
                    isSelected && styles.categoryPillTextSelected,
                  ]}
                >
                  {meta.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Active Order Banner (if an order is currently running) */}
      {activeOrder && (
        <View style={styles.activeOrderBannerWrapper}>
          <GoActiveOrderPill
            orderId={activeOrder.displayId}
            status={activeOrder.status}
            etaMinutes={11}
            itemSummary={`${activeOrder.items[0]?.name || "Warm meal"} + ${activeOrder.items.length - 1} more`}
            onPress={onNavigateToTracking}
          />
        </View>
      )}

      {/* 2-Column Food Grid */}
      <ScrollView
        contentContainerStyle={[
          styles.menuScrollContent,
          { paddingBottom: itemCount > 0 ? 140 : 90 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {filteredMenu.length === 0 ? (
          <GoEmptyState
            icon={<GoIcon.Search size={36} color={Palette.forestGreen} />}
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
        <View
          style={[
            styles.floatingCartWrapper,
            { bottom: Math.max(insets.bottom, 12) + 62 },
          ]}
        >
          <GoFloatingCartPill
            itemCount={itemCount}
            totalAmount={pricing.grandTotal}
            thumbnailUrls={cartThumbnails}
            onPress={onNavigateToCart}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  topBar: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xs,
    backgroundColor: Palette.cream,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  brandWordmark: {
    fontFamily: FontFamilies.display,
    fontSize: 26,
    fontWeight: "800",
    color: Palette.ink,
    letterSpacing: -0.6,
  },
  headerRightCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  slaBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.forestGreen,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: Radius.xs, // Crisp 4px square corner, no pill
  },
  slaLightning: {
    marginRight: 3,
  },
  slaBadgeText: {
    fontFamily: FontFamilies.mono,
    fontSize: 10,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  addressBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    backgroundColor: "rgba(38, 53, 40, 0.06)",
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
    ...(Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as any) : {}),
  },
  addressBarLabel: {
    flex: 1,
    fontFamily: FontFamilies.body,
    fontSize: 13,
    fontWeight: "500",
    color: Palette.ink,
  },
  // Legacy - kept for compatibility if referenced elsewhere
  whereButton: {
    flex: 1,
    minWidth: 0,
  },
  whereTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  pinIcon: {
    marginTop: 1,
  },
  deliverToText: {
    fontFamily: FontFamilies.display,
    fontSize: 22,
    fontWeight: "800",
    color: Palette.ink,
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  chevronIcon: {
    marginTop: 2,
    marginRight: 4,
  },
  addressLine: {
    fontFamily: FontFamilies.body,
    fontSize: 13.5,
    fontWeight: "500",
    color: Palette.textMuted,
    marginTop: 2,
    paddingLeft: 23,
  },
  profileBtn: {
    width: 38,
    height: 38,
    borderRadius: 19, // Circular profile avatar allowed per user exception & canonical web parity
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
    marginTop: 2,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as any) : {}),
  },
  profileIcon: {
    fontSize: 18,
  },
  searchSection: {
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.xs,
    marginBottom: 4,
  },
  greetBar: {
    paddingHorizontal: Spacing.md,
    paddingTop: 2,
    paddingBottom: 4,
  },
  greetContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  greetSpeed: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  greetDot: {
    fontSize: 13,
    fontWeight: "700",
    color: Palette.textMuted,
  },
  greetHub: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    fontWeight: "500",
    color: Palette.textMuted,
  },
  categoryBarWrapper: {
    marginVertical: Spacing.xs,
  },
  categoryScroll: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.sm, // Owner rule: square-shaped with small radius (6px), no circular pill
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.12)",
    marginRight: 8,
    gap: 6,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as any) : {}),
  },
  categoryPillSelected: {
    backgroundColor: Palette.deepGreen,
    borderColor: Palette.deepGreen,
  },
  categoryImage: {
    width: 20,
    height: 20,
    borderRadius: Radius.xs, // Small 4px corner radius
    backgroundColor: "#F3F4F6",
  },
  categoryEmoji: {
    fontSize: 13,
  },
  categoryPillText: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 13,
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
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  floatingCartWrapper: {
    position: "absolute",
    left: 0,
    right: 0,
  },
});
