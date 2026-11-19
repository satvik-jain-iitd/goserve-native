import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoBottomSheet, GoButton, GoIcon } from "@goserve/ui-components";

export interface HelpSupportModalProps {
  visible: boolean;
  onClose: () => void;
  orderId?: string;
}

export const HelpSupportModal: React.FC<HelpSupportModalProps> = ({
  visible,
  onClose,
  orderId,
}) => {
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null);

  const issues = [
    { id: "delay", label: "Where is my order / delay query", resolution: "Your rider is 4 minutes away. Route traffic is normal." },
    { id: "missing", label: "Item missing or wrong dish received", resolution: "We apologize! An instant refund of ₹139 has been initiated to your UPI handle." },
    { id: "packaging", label: "Packaging spilled or food quality feedback", resolution: "We take hygiene and packaging strictly. Our kitchen manager has been alerted." },
    { id: "payment", label: "Money debited but order failed", resolution: "Bank servers auto-reverse dropped payments within 24 hours. Your funds are 100% secure." },
  ];

  const handleSelect = (issue: typeof issues[0]) => {
    setSelectedIssue(issue.id);
    Alert.alert("GoServe Support", issue.resolution, [
      {
        text: "Understood",
        onPress: () => {
          setSelectedIssue(null);
          onClose();
        },
      },
    ]);
  };

  return (
    <GoBottomSheet
      visible={visible}
      onClose={onClose}
      title="How can we help?"
      subtitle={orderId ? `Regarding Order #${orderId}` : "GoServe Customer Support"}
    >
      <View style={styles.container}>
        {issues.map((issue) => (
          <TouchableOpacity
            key={issue.id}
            activeOpacity={0.7}
            onPress={() => handleSelect(issue)}
            style={styles.issueRow}
          >
            <Text style={styles.issueLabel}>{issue.label}</Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        ))}

        <View style={styles.supportFooter}>
          <Text style={styles.footerNote}>
            Need immediate kitchen intervention? Call our Laxmi Nagar Hub manager directly:
          </Text>
          <TouchableOpacity
            onPress={() => Alert.alert("Calling Kitchen Hub", "Dialing GoServe Central Kitchen: 011-45678900")}
            style={styles.callHubBtn}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
              <GoIcon.Phone size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.callHubText}>Call Hub Manager</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </GoBottomSheet>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.xs,
  },
  issueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm, // Square 6px
    backgroundColor: Palette.parchment,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  issueLabel: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  chevron: {
    color: Palette.muted,
    fontSize: 18,
    fontWeight: "700",
    marginLeft: 8,
  },
  supportFooter: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  footerNote: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: Spacing.sm,
  },
  callHubBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: Radius.sm, // Square 6px
    backgroundColor: Palette.sage,
  },
  callHubText: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontWeight: "800",
    fontSize: 13,
  },
});
