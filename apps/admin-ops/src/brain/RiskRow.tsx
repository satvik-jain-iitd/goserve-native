// A6-S14: the shadow risk level on the Ops order ticket (QA's pick, 12 Dec: one row in the ticket, rows like the admin lists).
// Watch only: no button, no action, it never blocks. Low or no signals: nothing. The level words are riskRule's (A6-S04): low, check, high.
import React from "react";
import { View, Text, type TextStyle, type ViewStyle } from "react-native";
import { useInk } from "@goserve/ui-components";
import type { RiskChose, RiskReason } from "@goserve/brain";
import { adminLayout } from "../screens/adminLayout";

export const RISK_REASON_WORDS: Readonly<Record<RiskReason, string>> = {
  refused_before: "refused before",
  money_not_paid_before: "money not paid before",
  big_first_bill: "big first bill",
  many_orders_fast: "many orders fast",
  late_first_order: "late first order",
};

export const RiskRow: React.FC<{ chose: RiskChose | null }> = ({ chose }) => {
  const { tokens } = useInk();
  if (!chose || chose.level === "low") return null;
  const a = adminLayout(tokens);
  return (
    <View style={a.pad as ViewStyle} testID="risk-row">
      <View style={a.row as ViewStyle}>
        <Text style={a.rowText as TextStyle}>{`Risk ${chose.level} (watch only): ${chose.reasons.map((r) => RISK_REASON_WORDS[r]).join(", ")}`}</Text>
      </View>
    </View>
  );
};
