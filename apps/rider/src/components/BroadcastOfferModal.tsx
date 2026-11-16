import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { BroadcastOffer } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { GoBottomSheet, GoButton } from "@goserve/ui-components";

export interface BroadcastOfferModalProps {
  offer: BroadcastOffer | null;
  onAccept: (offer: BroadcastOffer) => void;
  onReject: () => void;
}

export const BroadcastOfferModal: React.FC<BroadcastOfferModalProps> = ({
  offer,
  onAccept,
  onReject,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState(15);

  useEffect(() => {
    if (!offer) return;
    setSecondsRemaining(offer.expiresInSeconds || 15);

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onReject();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [offer]);

  if (!offer) return null;

  const timerProgress = secondsRemaining / 15;

  return (
    <GoBottomSheet
      visible={!!offer}
      onClose={onReject}
      title="Incoming Delivery Trip"
      subtitle={`Order #${offer.displayId} · ${offer.itemCount} items`}
      footer={
        <View style={styles.footerRow}>
          <GoButton
            title="Pass"
            onPress={onReject}
            variant="outline"
            size="lg"
            style={styles.passBtn}
          />
          <GoButton
            title={`Accept Trip · ${formatCurrencyINR(offer.estimatedEarnings)}`}
            onPress={() => onAccept(offer)}
            variant="primary"
            size="lg"
            style={styles.acceptBtn}
          />
        </View>
      }
    >
      <View style={styles.content}>
        {/* Animated Timer Bar */}
        <View style={styles.timerBarBg}>
          <View style={[styles.timerBarFill, { width: `${Math.round(timerProgress * 100)}%` }]} />
        </View>
        <Text style={styles.timerText}>{secondsRemaining}s to accept</Text>

        {/* Earnings Card */}
        <View style={styles.earningsCard}>
          <Text style={styles.earningsLabel}>ESTIMATED TRIP EARNINGS</Text>
          <Text style={styles.earningsValue}>{formatCurrencyINR(offer.estimatedEarnings)}</Text>
        </View>

        {/* Route Details */}
        <View style={styles.routeCard}>
          {/* Pickup Step */}
          <View style={styles.routeStep}>
            <View style={styles.stepDotPickup} />
            <View style={styles.stepTextCol}>
              <Text style={styles.stepType}>PICKUP ({offer.pickupDistanceKm} km away)</Text>
              <Text style={styles.stepAddress}>{offer.hubName}</Text>
            </View>
          </View>

          <View style={styles.routeLine} />

          {/* Delivery Step */}
          <View style={styles.routeStep}>
            <View style={styles.stepDotDrop} />
            <View style={styles.stepTextCol}>
              <Text style={styles.stepType}>DELIVERY ({offer.deliveryDistanceKm} km)</Text>
              <Text style={styles.stepAddress}>{offer.customerAddress}</Text>
            </View>
          </View>
        </View>
      </View>
    </GoBottomSheet>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingVertical: Spacing.xs,
  },
  timerBarBg: {
    height: 4,
    backgroundColor: Palette.border,
    borderRadius: 2,
    overflow: "hidden",
    marginBottom: 4,
  },
  timerBarFill: {
    height: "100%",
    backgroundColor: Palette.deepGreen,
  },
  timerText: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    textAlign: "right",
    marginBottom: Spacing.sm,
  },
  earningsCard: {
    backgroundColor: Palette.cream,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  earningsLabel: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  earningsValue: {
    ...Typography.price,
    color: Palette.deepGreen,
    fontSize: 26,
    fontWeight: "900",
    marginTop: 2,
  },
  routeCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  routeStep: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  stepDotPickup: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Palette.deepGreen,
    marginTop: 4,
    marginRight: 10,
  },
  stepDotDrop: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Palette.warmYellow,
    marginTop: 4,
    marginRight: 10,
  },
  routeLine: {
    width: 2,
    height: 20,
    backgroundColor: Palette.border,
    marginLeft: 5,
    marginVertical: 2,
  },
  stepTextCol: {
    flex: 1,
  },
  stepType: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  stepAddress: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 1,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  passBtn: {
    flex: 1,
  },
  acceptBtn: {
    flex: 2,
  },
});
