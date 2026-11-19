import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  StyleProp,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { MOCK_DELIVERY_ADDRESS } from "@goserve/api-client";
import { useCart } from "../state/CartContext";

export interface AccountScreenProps {
  onBackToHome?: () => void;
  onBack?: () => void;
  onOpenSignIn?: () => void;
  onEditProfile?: () => void;
  onOpenAreaModal?: () => void;
  onOpenOrders?: () => void;
  onSignOut?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const AccountScreen: React.FC<AccountScreenProps> = ({
  onBackToHome,
  onBack,
  onOpenSignIn,
  onEditProfile,
  onOpenAreaModal,
  onOpenOrders,
  onSignOut,
  style,
  testID = "account-screen",
}) => {
  const insets = useSafeAreaInsets();
  let address = MOCK_DELIVERY_ADDRESS;
  try {
    const cart = useCart();
    if (cart?.address) address = cart.address;
  } catch {
    // Graceful fallback when rendered in isolated test runner
  }
  const [pureVegOnly, setPureVegOnly] = useState(true);
  const [allowNotifications, setAllowNotifications] = useState(true);

  const handleBack = () => {
    (onBackToHome || onBack)?.();
  };

  const handleEditProfile = () => {
    (onOpenSignIn || onEditProfile)?.();
  };

  const handleSignOut = () => {
    if (onSignOut) {
      onSignOut();
    } else {
      Alert.alert("Sign Out", "Are you sure?");
    }
  };

  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* Header with safe area insets */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 10 }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn} accessibilityLabel="Back">
          <GoIcon.Back size={20} color={Palette.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Account & Profile</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* User Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>SJ</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.userName}>Satvik Jain</Text>
            <Text style={styles.userPhone}>+91 98765 43210</Text>
            <Text style={styles.userEmail}>satvik@goserve.in</Text>
          </View>
          <TouchableOpacity onPress={handleEditProfile} style={styles.editProfileBtn}>
            <Text style={styles.editProfileText}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* 100% Pure Veg Commitment Banner */}
        <View style={styles.vegPledgeCard}>
          <View style={styles.vegBadgeRow}>
            <View style={styles.vegDotOuter}>
              <View style={styles.vegDotInner} />
            </View>
            <Text style={styles.vegPledgeTitle}>100% PURE VEGETARIAN</Text>
          </View>
          <Text style={styles.vegPledgeBody}>
            GoServe runs dedicated pure vegetarian dark kitchens. No eggs, no meat, no shared cooking utensils ever.
          </Text>
          <View style={styles.vegTrustMetrics}>
            <View style={styles.trustMetricChip}>
              <GoIcon.Leaf size={14} color={Palette.forestGreen} style={{ marginRight: 6 }} />
              <Text style={styles.trustMetricText}>Pure Desi Ghee</Text>
            </View>
            <View style={styles.trustMetricChip}>
              <GoIcon.Spices size={14} color={Palette.forestGreen} style={{ marginRight: 6 }} />
              <Text style={styles.trustMetricText}>Freshly Ground Spices</Text>
            </View>
            <View style={styles.trustMetricChip}>
              <GoIcon.ShieldCheck size={14} color={Palette.forestGreen} style={{ marginRight: 6 }} />
              <Text style={styles.trustMetricText}>FSSAI Certified</Text>
            </View>
          </View>
        </View>

        {/* Saved Delivery Addresses */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>DELIVERY ADDRESS</Text>
            <TouchableOpacity onPress={onOpenAreaModal}>
              <Text style={styles.changeActionText}>Change Area</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.addressCard}>
            <View style={styles.addressLeft}>
              <GoIcon.Pin size={18} color={Palette.forestGreen} style={{ marginRight: Spacing.sm, marginTop: 2 }} />
              <View style={styles.addressDetails}>
                <View style={styles.addressLabelRow}>
                  <Text style={styles.addressLabel}>{address.label || "Home"}</Text>
                  <View style={styles.activePill}>
                    <Text style={styles.activePillText}>DEFAULT</Text>
                  </View>
                </View>
                <Text style={styles.addressText} numberOfLines={2}>
                  {address.houseNumber}, {address.streetName}
                </Text>
                <Text style={styles.addressSubtext}>
                  Pincode: {address.pincode} · ETA: ~14 mins
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Quick Order Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
          <TouchableOpacity
            style={styles.actionRow}
            onPress={onOpenOrders}
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <GoIcon.History size={18} color={Palette.forestGreen} style={{ marginRight: Spacing.sm }} />
              <Text style={styles.actionLabel}>Past Orders & Reorder</Text>
            </View>
            <Text style={styles.actionArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() =>
              Alert.alert(
                "GoServe Dark Kitchen Tour",
                "Our Laxmi Nagar Dark Kitchen operates within 2.5km of your address. Meals are cooked fresh in small batches by master chefs and delivered via electric bikes within 15 minutes."
              )
            }
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <GoIcon.Lightning size={16} color={Palette.forestGreen} style={{ marginRight: Spacing.sm }} />
              <Text style={styles.actionLabel}>Why GoServe Delivers in 14 Mins</Text>
            </View>
            <Text style={styles.actionArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Dietary & Notification Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PREFERENCES</Text>

          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>Theme: System</Text>
              <Text style={styles.toggleDesc}>
                Switch between Light and Dark mode
              </Text>
            </View>
            <TouchableOpacity style={styles.btnSmall}>
                <Text style={styles.btnSmallText}>Change</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>Strict Pure Veg Mode</Text>
              <Text style={styles.toggleDesc}>
                Show only 100% vegetarian meals and snacks
              </Text>
            </View>
            <Switch
              value={pureVegOnly}
              onValueChange={setPureVegOnly}
              trackColor={{ false: Palette.parchment, true: Palette.deepGreen }}
            />
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>Live Order Tracking Alerts</Text>
              <Text style={styles.toggleDesc}>
                WhatsApp & push notifications when rider arrives
              </Text>
            </View>
            <Switch
              value={allowNotifications}
              onValueChange={setAllowNotifications}
              trackColor={{ false: Palette.parchment, true: Palette.deepGreen }}
            />
          </View>
        </View>

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
            <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        {/* App Version & Help */}
        <View style={styles.footerSection}>

          <Text style={styles.versionText}>GoServe Mobile v1.0.0 (Native Expo SDK 58)</Text>
          <Text style={styles.taglineText}>
            Ghar jaisa swad, 14 minute mein aapke dwaar.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    backgroundColor: Palette.cream,
    borderBottomWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18, // Circular back button for profile header
    backgroundColor: Palette.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
  },
  backBtnText: {
    fontSize: 18,
    color: Palette.ink,
    fontWeight: "700",
  },
  headerTitle: {
    ...Typography.title,
    color: Palette.ink,
    fontSize: 17,
    fontWeight: "800",
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl * 2,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Owner mandate: square 6px
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Palette.deepGreen,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  avatarText: {
    color: Palette.white,
    fontSize: 18,
    fontWeight: "900",
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    ...Typography.title,
    color: Palette.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  userPhone: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  userEmail: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  editProfileBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.pill, // Profile circular/pill styling allowed per user exception
    backgroundColor: Palette.parchment,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.15)",
  },
  editProfileText: {
    ...Typography.caption,
    color: Palette.ink,
    fontWeight: "700",
    fontSize: 11,
  },
  vegPledgeCard: {
    backgroundColor: "#F0F5ED",
    borderRadius: Radius.sm, // Owner mandate: square 6px
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: "rgba(46, 125, 50, 0.2)",
    marginBottom: Spacing.md,
  },
  vegBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  vegDotOuter: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
    borderColor: Palette.vegGreen,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },
  vegDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.vegGreen,
  },
  vegPledgeTitle: {
    ...Typography.caption,
    color: Palette.vegGreen,
    fontWeight: "900",
    fontSize: 11,
    letterSpacing: 0.8,
  },
  vegPledgeBody: {
    ...Typography.bodySmall,
    color: Palette.ink,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  vegTrustMetrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
    gap: 8,
  },
  trustMetric: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "700",
    color: Palette.deepGreen,
    backgroundColor: Palette.white,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm, // Clean square 6px corner tags (no side-by-side pill clutter)
  },
  trustMetricChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.white,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm, // Clean square 6px corner tags
  },
  trustMetricText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "700",
    color: Palette.deepGreen,
  },
  section: {
    marginBottom: Spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  changeActionText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 12,
  },
  addressCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Owner mandate: square 6px
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
  },
  addressLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  addressIcon: {
    fontSize: 18,
    marginRight: 10,
    marginTop: 2,
  },
  addressDetails: {
    flex: 1,
  },
  addressLabelRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  addressLabel: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 14,
    fontWeight: "800",
  },
  activePill: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs, // Clean square 4px badge
    marginLeft: 8,
  },
  activePillText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontSize: 9,
    fontWeight: "900",
  },
  addressText: {
    ...Typography.bodySmall,
    color: Palette.ink,
    fontSize: 12,
    marginTop: 3,
  },
  addressSubtext: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Owner mandate: square 6px
    padding: Spacing.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
  },
  actionLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  actionEmoji: {
    fontSize: 16,
    marginRight: 10,
  },
  actionLabel: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 13,
    fontWeight: "700",
  },
  actionArrow: {
    fontSize: 18,
    color: Palette.textMuted,
    fontWeight: "700",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Owner mandate: square 6px
    padding: Spacing.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
  },
  toggleInfo: {
    flex: 1,
    marginRight: 10,
  },
  toggleTitle: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 13,
    fontWeight: "700",
  },
  toggleDesc: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  footerSection: {
    alignItems: "center",
    marginTop: Spacing.md,
  },
  versionText: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  taglineText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontSize: 11,
    marginTop: 3,
    fontStyle: "italic",
  },
  btnSmall: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    backgroundColor: Palette.parchment,
    borderRadius: Radius.sm, // Clean square 6px
  },
  btnSmallText: {
    ...Typography.caption,
    color: Palette.ink,
    fontWeight: "700",
  },
  signOutBtn: {
    padding: Spacing.md,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.error,
    borderRadius: Radius.sm, // Clean square 6px
    marginBottom: Spacing.lg,
  },
  signOutText: {
    color: Palette.error,
    textAlign: "center",
    fontWeight: "800",
  },
});
