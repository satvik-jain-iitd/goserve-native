import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  type ViewStyle,
  TouchableOpacity,
  ScrollView,
  Share,
  Platform,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, FontFamilies } from "@goserve/design-system";
import { GoIcon, InkButton, InkLanding, inkType, useInk, type InkTokens } from "@goserve/ui-components";
import Svg, { Circle, Path } from "react-native-svg";
import { cardWords } from "../lib/addresses";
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
export const FOUNDER_LINKEDIN = "https://www.linkedin.com/in/satvik-jain-iitd/";

export interface NoKitchenProps {
  address: string;
  ask?: "idle" | "busy" | "done";
  error?: string | null;
  offerPaise?: number | null;
  onChange: () => void;
  onTell?: () => void;
  onSaved?: () => void;
}

/** S27-0, web App.tsx 375 and 380 (d7bd130): the letter promises money only when the server stored the ask with an offer.
 *  A live build with no answer promises nothing; a picture build keeps the sample Rs 100. */
export const shownOffer = (live: boolean, server: number | null): number | null =>
  live ? (server && server > 0 ? server : null) : 10000;

/** S27b, web App.tsx 383-391 (d7bd130): the screen after the ask. Stored: done, with the server's offer (or none). Refused: idle again,
 *  with the server's line, so the button can be tapped again. */
export const areaAnswer = (r: { ok: true; offerPaise: number | null } | { ok: false; line: string }): { ask: "idle" | "done"; error: string | null; offer: number | null } =>
  r.ok ? { ask: "done", error: null, offer: r.offerPaise } : { ask: "idle", error: r.line, offer: null };

export function NoKitchen({
  address,
  ask,
  error = null,
  offerPaise = 10000, // Rs 100 off promise
  onChange,
  onTell,
  onSaved,
}: NoKitchenProps) {
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);
  const [isAsking, setIsAsking] = useState(false);   // only when the caller does not say (no ask prop)

  const placeName = cardWords(address.trim() || null).name;   // web: the first part of the place, as on the card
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
    if (ask === undefined) setIsAsking(true);
  };

  // S27b: with an ask from the caller, the letter shows only once the server stored it (a refusal keeps the button and its line).
  if (ask === "done" || (ask === undefined && isAsking)) {
    return <FounderNote place={cardWords(address.trim() || null).name} offText={offText} onShare={handleShare} copied={copied} onChange={onChange} />;
  }

  // State "no-kitchen" (parity pass 1, 10 Dec 2026): web's NoKitchen at 62d2cf4 on the shared landing parts, laid out from
  // web's phone-true measurements (evidence/web/62d2cf4/states/no-kitchen). The letter after "Tell me" is not rebuilt yet.
  return <NoKitchenAsk address={address} busy={ask === "busy"} error={error} onChange={onChange} onTell={handleTell} onSaved={onSaved} />;
}

/** The letter's numbers (ui.css 872 to 886), so a test can hold them against web's phone-true measurements. */
export const founderLayout = ({ color }: InkTokens) =>
  ({
    // .ui-founder-top: 12 under the slip head; a 52 round photo, 12, the heading in two sentences (Bricolage 800, 22 / 24.2)
    top: { marginTop: 12, flexDirection: "row", alignItems: "center", gap: 12 },
    heading: { flex: 1, flexDirection: "row", flexWrap: "wrap" },
    headingText: { ...inkType("display", 800, 22, 24.2), letterSpacing: -0.44, color: color.mdOnSurface },
    // .ui-founder-text: 12 under; paragraphs 8 apart, Anek Latin 400 at 15 / 21.75; a pause of 8 before the rule; the motto 4 lower
    text: { marginTop: 12, gap: 8 },
    para: { ...inkType("body", 400, 15, 21.75), color: color.mdOnSurface },
    bold: { ...inkType("body", 700, 15, 21.75) },
    pause: { height: 8 },
    motto: { marginTop: 4 },
    // .ui-founder-by: the signature 16 under (12 + 4), Caveat 600 at 34 / 37.4; the links 2 under, DM Mono 12 / 17.4 muted
    sign: { marginTop: 16, ...inkType("hand", 600, 34, 37.4), color: color.mdOnBackground },
    links: { marginTop: 2, ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    link: { textDecorationLine: "underline" },
    foot: { marginTop: "auto", paddingTop: 12, gap: 12 },
    note: { ...inkType("body", 400, 14, 20.3), textAlign: "center", color: color.textMuted },
  }) as const;

const FounderNote: React.FC<{ place: string; offText: string | null; onShare: () => void; copied: boolean; onChange: () => void }> = ({ place, offText, onShare, copied, onChange }) => {
  const { tokens } = useInk();
  const s = founderLayout(tokens);
  const open = (url: string) => { Linking.openURL(url).catch(() => {}); };
  return (
    // State founder-note (parity pass 1): web's FounderNote on the shared landing, no kicker; the slip head is the letter's line.
    <InkLanding kicker={null} head={{ app: FOUNDER_KICKER, right: "" }} label={FOUNDER_KICKER} testID="no-kitchen-founder-note">
      <View style={s.top as ViewStyle}>
        <Svg width={52} height={52} viewBox="0 0 52 52" accessibilityLabel="Photo of Satvik (placeholder)">
          <Circle cx={26} cy={26} r={26} fill={tokens.color.mdSurfaceVariant} />
          <Circle cx={26} cy={21} r={9} fill={tokens.color.textMuted} />
          <Path d="M9 45c3-9 10-13 17-13s14 4 17 13" fill={tokens.color.textMuted} />
        </Svg>
        <View accessibilityRole="header" style={s.heading as ViewStyle}>
          <Text style={s.headingText}>{FOUNDER_TITLE[0]} </Text>
          <Text style={s.headingText}>{FOUNDER_TITLE[1]}</Text>
        </View>
      </View>
      <View style={s.text as ViewStyle}>
        <Text style={s.para}>We don't reach {place} yet. I am sorry you came all this way for nothing today.</Text>
        <Text style={s.para}>We are a small, new kitchen, and we are growing fast. You trusted us first. That means a lot to me.</Text>
        {offText ? <Text style={s.para}>So here is my promise: the day we open in {place}, your first order is <Text style={s.bold}>{offText}</Text>. We will message you.</Text> : null}
        <View style={s.pause} />
        <Text style={s.para}>{FOUNDER_RULE}</Text>
        <Text style={[s.para, s.motto]}><Text style={s.bold}>{FOUNDER_MOTTO[0]}</Text>{"\n"}{FOUNDER_MOTTO[1]}</Text>
      </View>
      <Text style={s.sign}>{FOUNDER_SIGN}</Text>
      <Text style={s.links}>
        <Text accessibilityRole="link" style={s.link} onPress={() => open(FOUNDER_LINKEDIN)}>LinkedIn</Text> · <Text accessibilityRole="link" style={s.link} onPress={() => open(FOUNDER_SITE)}>letsdwelo.in</Text>
      </Text>
      <View style={s.foot as ViewStyle}>
        <InkButton testID="share-note-btn" label="Share this note" onPress={onShare} />
        {copied ? <Text accessibilityRole="text" accessibilityLiveRegion="polite" style={s.note}>Copied. Paste it anywhere.</Text> : null}
        <InkButton testID="founder-change-location-btn" variant="ghost" label="Change location" onPress={onChange} />
      </View>
    </InkLanding>
  );
};

/** The ask's numbers, so a test can hold them against web's (ui.css 858 to 861, 913, 233). */
export const noKitchenLayout = ({ color }: InkTokens) =>
  ({
    // .ui-nkplace: 39, 244.47, 334 x 69.48: 12 under the title; a 1 px line above and below; 12 inside; icon 22, 12, the words
    place: { marginTop: 12, flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.mdOutlineVariant },
    words: { flex: 1, minWidth: 0 },
    name: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    rest: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    // the buttons follow the place, 12 apart (web's slip body gap), not at the slip's foot: measured at y 325.95 and 393.95
    button: { marginTop: 12 },
    // .ui-field-error: centred, 14, 600, the error colour; 12 under the main button
    error: { marginTop: 12, ...inkType("body", 600, 14, 20.3), textAlign: "center", color: color.error },
  }) as const;

const NoKitchenAsk: React.FC<{ address: string; busy: boolean; error: string | null; onChange: () => void; onTell: () => void; onSaved?: () => void }> = ({ address, busy, error, onChange, onTell, onSaved }) => {
  const { tokens } = useInk();
  const s = noKitchenLayout(tokens);
  const place = cardWords(address.trim() || null);
  return (
    <InkLanding title="We don't reach here yet" label="No kitchen here" testID="no-kitchen-screen">
      <View testID="no-kitchen-place" style={s.place as ViewStyle}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={tokens.color.mdPrimary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
          <Circle cx={12} cy={10} r={2.5} />
        </Svg>
        <View style={s.words}>
          <Text style={s.name}>{place.name}</Text>
          {place.rest ? <Text style={s.rest}>{place.rest}</Text> : null}
        </View>
      </View>
      <InkButton testID="tell-me-btn" variant="ghost" label="Tell me when you come here" disabled={busy} onPress={onTell} style={s.button} />
      {onSaved && <InkButton testID="deliver-saved-btn" variant="ghost" label="Deliver to a saved address" onPress={onSaved} style={s.button} />}
      {/* board LF12: the filled button is last */}
      <InkButton testID="change-location-btn" label="Change location" onPress={onChange} style={s.button} />
      {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
    </InkLanding>
  );
};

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
