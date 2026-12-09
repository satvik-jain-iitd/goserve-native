import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Share,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { rs } from "@goserve/shared-utils";

export const FOUNDER_KICKER = "A letter from co-founder Satvik Jain";
export const FOUNDER_TITLE = ["You found us early.", "Thank you."];
export const FOUNDER_RULE = "At GoServe we have one rule.";
export const FOUNDER_MOTTO = [
  "Pahle banda, phir dhanda.",
  "People first, business after.",
];
export const FOUNDER_SIGN = "Satvik";
export const FOUNDER_SITE = "https://letsdwelo.in/";

export interface NoKitchenProps {
  address: string;
  ask?: "idle" | "busy" | "done";
  error?: string | null;
  offerPaise?: number | null;
  onChange: () => void;
  onTell?: () => void;
  onSaved?: () => void;
}

export function NoKitchen({
  address,
  ask = "idle",
  error = null,
  offerPaise = 10000, // Rs 100 off promise
  onChange,
  onTell,
  onSaved,
}: NoKitchenProps) {
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);
  const [isAsking, setIsAsking] = useState(ask === "done");

  const placeName = address.split(",")[0]?.trim() || "your area";
  const offText = offerPaise ? `${rs(Math.round(offerPaise / 100))} off` : null;

  const handleShare = async () => {
    const text = [
      FOUNDER_KICKER,
      `*${FOUNDER_TITLE.join(" ")}*`,
      `We don't reach ${placeName} yet. I am sorry you came all this way for nothing today.`,
      "We are a small, new kitchen, and we are growing fast. You trusted us first. That means a lot to me.",
      offText
        ? `So here is my promise: the day we open in ${placeName}, your first order is ${offText}. We will message you.`
        : "",
      FOUNDER_RULE,
      `*${FOUNDER_MOTTO[0]}*\n${FOUNDER_MOTTO[1]}`,
      FOUNDER_SIGN,
      FOUNDER_SITE,
    ]
      .filter(Boolean)
      .join("\n\n");

    try {
      if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      } else {
        await Share.share({
          title: "A note from GoServe",
          message: text,
        });
      }
    } catch {
      // User cancelled share
    }
  };

  const handleTell = () => {
    onTell?.();
    setIsAsking(true);
  };

  if (isAsking) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20 }]} testID="no-kitchen-founder-note">
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header Lockup */}
          <View style={styles.header}>
            <Text style={styles.brandTitle}>GoServe</Text>
            <Text style={styles.kicker}>Hot meals from our kitchen for you in 20 mins</Text>
          </View>

          {/* Letter Slip (.ui-slip.ui-founder) */}
          <View style={styles.letterSlip}>
            <Text style={styles.founderKicker}>{FOUNDER_KICKER}</Text>

            {/* Satvik Top Identity Lockup */}
            <View style={styles.founderTop}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarInitial}>SJ</Text>
              </View>
              <View>
                <Text style={styles.founderHeading}>{FOUNDER_TITLE[0]}</Text>
                <Text style={styles.founderSubheading}>{FOUNDER_TITLE[1]}</Text>
              </View>
            </View>

            {/* Letter Text */}
            <View style={styles.letterBody}>
              <Text style={styles.letterPara}>
                We don't reach {placeName} yet. I am sorry you came all this way for nothing today.
              </Text>
              <Text style={styles.letterPara}>
                We are a small, new kitchen, and we are growing fast. You trusted us first. That means a lot to me.
              </Text>
              {offText && (
                <Text style={styles.letterPara}>
                  So here is my promise: the day we open in {placeName}, your first order is{" "}
                  <Text style={styles.boldText}>{offText}</Text>. We will message you.
                </Text>
              )}

              <View style={styles.divider} />

              <Text style={styles.ruleText}>{FOUNDER_RULE}</Text>
              <Text style={styles.mottoHindi}>{FOUNDER_MOTTO[0]}</Text>
              <Text style={styles.mottoEnglish}>{FOUNDER_MOTTO[1]}</Text>

              <Text style={styles.signText}>{FOUNDER_SIGN}</Text>
              <Text style={styles.linksText}>LinkedIn · letsdwelo.in</Text>
            </View>

            {/* Actions */}
            <TouchableOpacity
              style={styles.btnPrimary}
              onPress={handleShare}
              activeOpacity={0.85}
              testID="share-note-btn"
            >
              <Text style={styles.btnPrimaryText}>Share this note</Text>
            </TouchableOpacity>

            {copied && <Text style={styles.copiedNote}>Copied. Paste it anywhere.</Text>}

            <TouchableOpacity
              style={styles.btnGhost}
              onPress={onChange}
              activeOpacity={0.8}
              testID="founder-change-location-btn"
            >
              <Text style={styles.btnGhostText}>Change location</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20 }]} testID="no-kitchen-screen">
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.brandTitle}>GoServe</Text>
          <Text style={styles.kicker}>Hot meals from our kitchen for you in 20 mins</Text>
        </View>

        {/* Paper Slip Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>We don't reach here yet</Text>

          {/* Place Tag with Pin Icon */}
          <View style={styles.placeTag}>
            <GoIcon.Pin size={16} color={Palette.forestGreen} style={{ marginRight: 6 }} />
            <Text style={styles.placeName} numberOfLines={2}>
              {address}
            </Text>
          </View>

          {/* Tell Me Action */}
          <TouchableOpacity
            style={styles.btnGhost}
            onPress={handleTell}
            activeOpacity={0.8}
            testID="tell-me-btn"
          >
            <Text style={styles.btnGhostText}>Tell me when you come here</Text>
          </TouchableOpacity>

          {/* Saved Addresses Action */}
          {onSaved && (
            <TouchableOpacity
              style={styles.btnGhost}
              onPress={onSaved}
              activeOpacity={0.8}
              testID="deliver-saved-btn"
            >
              <Text style={styles.btnGhostText}>Deliver to a saved address</Text>
            </TouchableOpacity>
          )}

          {/* Change Location Action */}
          <TouchableOpacity
            style={styles.btnPrimary}
            onPress={onChange}
            activeOpacity={0.85}
            testID="change-location-btn"
          >
            <Text style={styles.btnPrimaryText}>Change location</Text>
          </TouchableOpacity>

          {error && <Text style={styles.errorText}>{error}</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  scrollContent: {
    paddingHorizontal: 20,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  brandTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 32,
    fontWeight: "700",
    color: Palette.forestGreen,
    letterSpacing: -0.5,
  },
  kicker: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.textMuted,
    marginTop: 6,
    textAlign: "center",
  },
  card: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "#DEE3D8",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
    gap: 14,
  },
  cardTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 22,
    fontWeight: "600",
    color: Palette.ink,
    textAlign: "center",
  },
  placeTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F4F6F0",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 8,
    marginVertical: 4,
  },
  placeIcon: {
    fontSize: 16,
  },
  placeName: {
    flex: 1,
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.ink,
    fontWeight: "500",
  },
  letterSlip: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "#DEE3D8",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
    gap: 14,
  },
  founderKicker: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  founderTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingBottom: 8,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontFamily: FontFamilies.display,
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  founderHeading: {
    fontFamily: FontFamilies.display,
    fontSize: 20,
    fontWeight: "700",
    color: Palette.ink,
  },
  founderSubheading: {
    fontFamily: FontFamilies.display,
    fontSize: 18,
    color: Palette.forestGreen,
  },
  letterBody: {
    gap: 12,
  },
  letterPara: {
    fontFamily: FontFamilies.body,
    fontSize: 15,
    lineHeight: 22,
    color: Palette.ink,
  },
  boldText: {
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  divider: {
    height: 1,
    backgroundColor: "#E4E6D9",
    marginVertical: 4,
  },
  ruleText: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.textMuted,
  },
  mottoHindi: {
    fontFamily: FontFamilies.display,
    fontSize: 18,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  mottoEnglish: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.textMuted,
  },
  signText: {
    fontFamily: FontFamilies.display,
    fontSize: 18,
    fontWeight: "600",
    color: Palette.ink,
    marginTop: 6,
  },
  linksText: {
    fontFamily: FontFamilies.body,
    fontSize: 12,
    color: Palette.textMuted,
  },
  btnPrimary: {
    height: 48,
    borderRadius: Radius.sm, // Owner rule: square-corner 6px
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPrimaryText: {
    fontFamily: FontFamilies.body,
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  btnGhost: {
    height: 46,
    borderRadius: Radius.sm, // Owner rule: square-corner 6px
    borderWidth: 1,
    borderColor: "#DEE3D8",
    backgroundColor: "#FAFBF8",
    alignItems: "center",
    justifyContent: "center",
  },
  btnGhostText: {
    fontFamily: FontFamilies.body,
    fontSize: 15,
    fontWeight: "600",
    color: Palette.ink,
  },
  copiedNote: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: Palette.forestGreen,
    textAlign: "center",
  },
  errorText: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: "#C5221F",
    textAlign: "center",
  },
});
