// "You": port of origin/main:app/src/screens/AccountScreen.tsx, parity pass 1 (state account at 62d2cf4, measured as a
// phone draws it). Same sections, same words, same order. The page is web's .ui-you-page: a lime name card and cards by
// group on the You page colour; the last card holds the two risky actions in the error colour.
// Data in via props, taps out via callbacks. No network and no auth here.
import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Image, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkButton, InkField, InkIcon, InkInput, InkSheet, InkSheetTitle, InkSwitch, inkType, ScrollCue, sheetLayout, useInk, type InkTokens } from "@goserve/ui-components";
import { tabsHeight } from "../components/BottomNav";
import SignIn from "./SignIn";
import { ConsentNotice } from "../brain/ConsentNotice";

export type Look = "day" | "night";

export interface AccountScreenProps {
  name: string; phone: string; address: string; photo: string | null; email: string | null;
  onName: (v: string) => void; onPhone: (v: string) => void;
  alerts: "ask" | "on" | "off" | "none"; onAlerts: () => void; alertsError?: string | null;
  live: { label: string; no: string; onOpen: () => void } | null;
  onForget: () => void;
  onDeleteAccount: () => Promise<string | null>;   // a message when it was refused, null when it worked
  onMenu: () => void; onAddresses: () => void; onOrders: () => void;
  // Native only: what web does inside the screen (auth, events, links, storage) comes in as props.
  signedInName?: string | null; signInError?: string | null;
  onContinueWithGoogle: () => void; onSignOut: () => void;
  onFeedback: () => void;
  onPrivacy: () => void; onTerms: () => void;
  look?: Look; onLook?: (t: Look) => void;
  build?: string;
  /** F6-S14: what we keep and the yes or no switches (draft words), after the sign-out card. Left out: not shown. */
  privacy?: Omit<React.ComponentProps<typeof ConsentNotice>, "onDone">;
}

export const buildLabel = (build: string | undefined): string => `Build ${build && build !== "dev" ? build.slice(0, 7) : "dev"}`;

// Web lib/alerts.ts (story 1995): "denied" comes from the phone or from the browser, so the line names no one place.
export const alertsLine = (a: AccountScreenProps["alerts"]): string =>
  a === "none" ? "Blocked for GoServe. Allow notifications for GoServe in settings, then come back." : a === "on" ? "On for this phone" : a === "off" ? "Off for this phone" : "";

/** Web's You page numbers (ui.css 163 to 164, 222, 330 to 355, 689 to 694, 757, 919 to 934, 35 to 37). */
export const accountLayout = ({ color, size }: InkTokens) =>
  ({
    // .ui-you-page: the You page colour; 12 below the status bar (an iPhone: below the notch), 16 at the sides, 24 under
    page: { flex: 1, backgroundColor: color.youPage },
    scroll: { paddingHorizontal: 16, paddingBottom: 24 },
    // .ui-you-top: the 48 round Back (a 1 px line, the surface, a soft shadow), 12, the title Bricolage 800 22; 16 under
    top: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
    back: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: color.mdOutlineVariant, backgroundColor: color.mdSurface, alignItems: "center", justifyContent: "center", boxShadow: [{ offsetX: 0, offsetY: 8, blurRadius: 24, color: "rgba(38, 53, 40, 0.12)" }] },
    h1: { ...inkType("display", 800, 22, 31.9), letterSpacing: -0.44, color: color.youPageText },
    cards: { gap: 12 },
    // .ui-you-card: 4 and 16 inside, a 1 px line, corners 12, the surface; lime: 16 inside, lime soft, dark ink in both themes
    card: { paddingVertical: 4, paddingHorizontal: 16, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 12, backgroundColor: color.mdSurface },
    lime: { paddingVertical: 16, paddingHorizontal: 16, backgroundColor: color.limeSoft },
    risky: { marginTop: 12 },
    head: { flexDirection: "row", alignItems: "center", gap: 12 },
    photo: { width: 48, height: 48, borderRadius: 24, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: color.mdPrimary },
    initial: { ...inkType("display", 800, 20, 24), color: color.mdOnPrimary },
    who: { flex: 1, minWidth: 0, gap: 2 },
    h2: { ...inkType("display", 800, 22, 24.2), letterSpacing: -0.44, color: color.mdOnTertiaryContainer },
    whoSub: { ...inkType("mono", 400, 13, 18.85), color: color.mdOnTertiaryContainer },
    // .ui-link on lime: 700, underlined, the dark ink
    link: { ...inkType("body", 700, 16, 23.2), color: color.mdOnTertiaryContainer, textDecorationLine: "underline" },
    linkTap: { minHeight: 24, justifyContent: "center" },
    // the place row on lime: 12 above; Change keeps 8 inside but none on the right, so its edge sits under Edit's
    place: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 12 },
    placeWords: { flex: 1, minWidth: 0, gap: 2 },
    small: { ...inkType("mono", 400, 12, 17.4), color: color.mdOnTertiaryContainer },
    placeText: { ...inkType("body", 400, 16, 23.2), color: color.mdOnTertiaryContainer },
    change: { paddingVertical: 8, paddingLeft: 8 },
    form: { marginTop: 12, gap: 16 },
    // .ui-google: 16 above, 12 under, a 1 px line under
    google: { paddingTop: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant, alignItems: "flex-start" },
    // .ui-row in a card: 52 high, no line; the words 16 / 23.2; the arrow 20 in the action colour
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 52 },
    rowText: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    go: { ...inkType("body", 400, 20, 20), color: color.mdPrimary },
    rowLabel: { flex: 1, gap: 2, paddingVertical: 8 },
    rowStrong: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    rowSub: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    riskyText: { color: color.mdError },
    error: { ...inkType("body", 600, 14, 20.3), color: color.mdError },
    // .ui-look: 16 above and under, 8 between, a 1 px line under; .ui-chip: 44 high, 16 inside, a 1 px outline, Anek 500 13
    look: { gap: 8, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    lookHead: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: { minHeight: 44, paddingHorizontal: 16, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, alignItems: "center", justifyContent: "center" },
    chipOn: { backgroundColor: color.mdPrimary, borderColor: color.mdPrimary },
    chipText: { ...inkType("body", 500, 13, 18.85), color: color.mdOnBackground },
    chipTextOn: { color: color.mdOnPrimary },
    // .ui-legal: 16 above (and the column's 12), 8 under; DM Mono 11, centred, the You page's words
    legal: { marginTop: 16, marginBottom: 8, flexDirection: "row", justifyContent: "center", alignItems: "center" },
    legalText: { ...inkType("mono", 400, 11, 15.95), color: color.youPageText, textAlign: "center" },
    legalLink: { textDecorationLine: "underline" },
    // .ui-edit-bar and .ui-row-pair: 12 above, 16 at the sides, 24 under; two equal halves 12 apart
    editBar: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 24, backgroundColor: color.youPage, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant },
    pair: { flexDirection: "row", gap: 12 },
    half: { flex: 1, paddingHorizontal: 12 },
    sheetBody: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
  }) as const;

export const AccountScreen: React.FC<AccountScreenProps> = ({
  name, phone, address, photo, email, onName, onPhone, alerts, onAlerts, alertsError, live, onForget, onDeleteAccount,
  onMenu, onAddresses, onOrders, signedInName, signInError, onContinueWithGoogle, onSignOut, onFeedback, onPrivacy, onTerms,
  look: lookProp, onLook, build, privacy,
}) => {
  const insets = useSafeAreaInsets();
  const { tokens, pinTheme } = useInk();
  const s = accountLayout(tokens);
  const [photoBad, setPhotoBad] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ name, phone });   // Edit opens a draft; Save applies it, Cancel drops it
  const look: Look = lookProp ?? (tokens.theme === "night" ? "night" : "day");
  const [signingOut, setSigningOut] = useState(false);
  const [deleting, setDeleting] = useState<null | { busy: boolean; error: string | null }>(null);
  // web: Day is the default, not a pin (#225); Night is pinned and kept (gs-theme), so the whole app follows at once
  const pick = (t: Look) => { if (onLook) onLook(t); else pinTheme(t === "day" ? null : t); };
  const arrow = <Text style={s.go as TextStyle}>›</Text>;
  const sheetActs = sheetLayout(tokens).button;

  return (
    <View style={[s.page as ViewStyle, { paddingTop: insets.top + 12 }]} testID="account-screen" accessibilityLabel="You">
      {/* CR-0024: the list meets the tab bar, or the edit bar while editing (the page colour) */}
      <ScrollCue testID="account-cue" lift={editing ? 0 : tabsHeight(insets.bottom)} meets={editing ? tokens.color.youPage : tokens.color.mdSurface} off={signingOut || deleting !== null}>{(cue) => (
      <ScrollView {...cue} contentContainerStyle={[s.scroll as ViewStyle, { paddingBottom: 24 + insets.bottom }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={s.top as ViewStyle}>
          <Pressable testID="back" accessibilityRole="button" accessibilityLabel="Back" onPress={onMenu} style={s.back as ViewStyle}>
            <InkIcon name="back" size={22} color={tokens.color.mdOnSurface} />
          </Pressable>
          <Text accessibilityRole="header" style={s.h1 as TextStyle}>You</Text>
        </View>

        {/* ponytail: web 62d2cf4 shows a live order as the glass capsule over the menu (story 1895), not here; native keeps this row until the capsule is ported */}
        {live && (
          <Pressable testID="live" accessibilityRole="button" onPress={live.onOpen} style={[s.card as ViewStyle, s.row as ViewStyle, { marginBottom: 12 }]}>
            <Text style={s.rowStrong}>{live.label}</Text>
            <Text style={[s.rowText, { flex: 1 }, inkType("mono", 400, 13, 18.85)]}>No. {live.no}</Text>
            {arrow}
          </Pressable>
        )}

        <View style={s.cards as ViewStyle}>
          <View style={[s.card as ViewStyle, s.lime as ViewStyle]} testID="account" accessibilityLabel="Delivery details">
            <View style={s.head as ViewStyle}>
              <View style={s.photo as ViewStyle}>
                {photo && !photoBad
                  ? <Image source={{ uri: photo }} style={{ width: 48, height: 48 }} onError={() => setPhotoBad(true)} />
                  : <Text style={s.initial}>{name.trim().charAt(0).toUpperCase() || "·"}</Text>}
              </View>
              <View style={s.who as ViewStyle}>
                <Text style={s.h2 as TextStyle} numberOfLines={1}>{name.trim() || "You"}</Text>
                <Text style={s.whoSub} numberOfLines={1}>{[phone, email].filter(Boolean).join(" · ") || "No details saved yet"}</Text>
              </View>
              {!editing && (
                <Pressable testID="edit" accessibilityRole="button" accessibilityLabel="Edit delivery details" style={s.linkTap as ViewStyle}
                  onPress={() => { setDraft({ name, phone }); setEditing(true); }}>
                  <Text style={s.link as TextStyle}>Edit</Text>
                </Pressable>
              )}
            </View>
            {editing && (
              <View style={s.form as ViewStyle}>
                <InkField label="Your name">
                  <InkInput testID="acc-name" accessibilityLabel="Your name" value={draft.name} maxLength={80} onChangeText={(v) => setDraft({ ...draft, name: v })} />
                </InkField>
                <InkField label="Phone">
                  <InkInput testID="acc-phone" accessibilityLabel="Phone" mono keyboardType="number-pad" maxLength={10} value={draft.phone} onChangeText={(v) => setDraft({ ...draft, phone: v.replace(/\D/g, "") })} />
                </InkField>
              </View>
            )}
            {/* Web's PlaceRow. Web can say "Far from your current location"; the customer never sees km (owner rule). */}
            <View style={s.place as ViewStyle} accessibilityLabel="Serving at">
              <View style={s.placeWords as ViewStyle}>
                <Text style={s.small}>Serving at</Text>
                <Text style={s.placeText}>{address.trim() || "Not set yet"}</Text>
              </View>
              <Pressable testID="change-address" accessibilityRole="button" accessibilityLabel="Change address" onPress={onAddresses} style={s.change}>
                <Text style={s.link as TextStyle}>Change</Text>
              </Pressable>
            </View>
          </View>

          <View style={s.google as ViewStyle}>
            <SignIn name={signedInName} error={signInError} onContinueWithGoogle={onContinueWithGoogle} onSignOut={onSignOut} />
          </View>

          <View style={s.card as ViewStyle}>
            <Pressable testID="saved-addresses" accessibilityRole="button" onPress={onAddresses} style={s.row as ViewStyle}><Text style={s.rowText}>Saved addresses</Text>{arrow}</Pressable>
            <Pressable testID="your-orders" accessibilityRole="button" onPress={onOrders} style={s.row as ViewStyle}><Text style={s.rowText}>Your orders</Text>{arrow}</Pressable>
          </View>

          <View style={s.card as ViewStyle}>
            <View style={s.row as ViewStyle}>
              <View style={s.rowLabel as ViewStyle}>
                <Text style={s.rowStrong}>Order alerts</Text>
                {alertsLine(alerts) ? <Text style={s.rowSub}>{alertsLine(alerts)}</Text> : null}
              </View>
              <InkSwitch testID="alerts" label="Order alerts" value={alerts === "on"} disabled={alerts === "none"} onValueChange={onAlerts} />
            </View>
            {alertsError ? <Text accessibilityRole="alert" style={s.error}>{alertsError}</Text> : null}
            <View style={s.look as ViewStyle} accessibilityLabel="Look">
              <Text style={s.lookHead} accessibilityRole="header">Look</Text>
              <View style={s.chips as ViewStyle}>
                {(["day", "night"] as const).map((t) => (
                  <Pressable key={t} testID={`look-${t}`} accessibilityRole="button" accessibilityState={{ selected: look === t }} onPress={() => pick(t)}
                    style={[s.chip as ViewStyle, look === t && s.chipOn]}>
                    <Text style={[s.chipText, look === t && s.chipTextOn]}>{t === "day" ? "Day" : "Night"}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <View style={s.card as ViewStyle}>
            <Pressable testID="feedback" accessibilityRole="button" onPress={() => { onMenu(); onFeedback(); }} style={s.row as ViewStyle}>
              <View style={s.rowLabel as ViewStyle}>
                <Text style={s.rowStrong}>Help us improve</Text>
                <Text style={s.rowSub}>Tell us what to fix or add. We read every note.</Text>
              </View>
              {arrow}
            </Pressable>
          </View>

          <View style={[s.card as ViewStyle, s.risky]}>
            <Pressable testID="sign-out" accessibilityRole="button" onPress={() => setSigningOut(true)} style={s.row as ViewStyle}><Text style={[s.rowText, s.riskyText]}>Sign out of this phone</Text></Pressable>
            <Pressable testID="delete-account" accessibilityRole="button" onPress={() => setDeleting({ busy: false, error: null })} style={s.row as ViewStyle}><Text style={[s.rowText, s.riskyText]}>Delete my account</Text></Pressable>
          </View>

          {privacy && <ConsentNotice {...privacy} />}

          <View style={s.legal as ViewStyle}>
            <Text testID="privacy" accessibilityRole="link" onPress={onPrivacy} style={[s.legalText as TextStyle, s.legalLink]}>Privacy</Text>
            <Text style={s.legalText as TextStyle}> · </Text>
            <Text testID="terms" accessibilityRole="link" onPress={onTerms} style={[s.legalText as TextStyle, s.legalLink]}>Terms</Text>
          </View>
          <Text style={[s.legalText as TextStyle, { marginTop: 16, marginBottom: 8 }]}>{buildLabel(build)}</Text>
        </View>
      </ScrollView>
      )}</ScrollCue>

      {editing && (   /* the answers sit in a bar at the bottom of the page, Cancel left and Save last, right */
        <View style={[s.editBar as ViewStyle, { paddingBottom: Math.max(24, insets.bottom) }]}>
          <View style={s.pair as ViewStyle}>
            <InkButton testID="edit-cancel" variant="ghost" label="Cancel" onPress={() => setEditing(false)} style={s.half} />
            <InkButton testID="edit-save" label="Save" onPress={() => { onName(draft.name); onPhone(draft.phone); setEditing(false); }} style={s.half} />
          </View>
        </View>
      )}

      {(
        <InkSheet label="Sign out of this phone?" visible={signingOut} onClose={() => setSigningOut(false)} testID="sign-out-sheet">
          <InkSheetTitle>Sign out of this phone?</InkSheetTitle>
          <Text style={s.sheetBody}>This phone forgets your details. Your orders stay in your account.</Text>
          <View style={[s.pair as ViewStyle, sheetActs]}>
            <InkButton testID="stay-signed-in" variant="ghost" label="Stay signed in" onPress={() => setSigningOut(false)} style={s.half} />
            <InkButton testID="sign-out-confirm" label="Sign out" onPress={() => { setSigningOut(false); onForget(); }} style={s.half} />
          </View>
        </InkSheet>
      )}

      {(
        <InkSheet label="Delete your account?" visible={deleting !== null} testID="delete-sheet">
          <InkSheetTitle>Delete your account?</InkSheetTitle>
          <Text style={s.sheetBody}>Your orders, saved details and Google link are deleted. This cannot be undone.</Text>
          {deleting?.error ? <Text accessibilityRole="alert" style={s.error}>{deleting.error}</Text> : null}
          <View style={[s.pair as ViewStyle, sheetActs]}>   {/* web story 1705: red Delete left, Keep it last on the right */}
            <InkButton testID="delete-confirm" variant="danger" waiting={!!deleting?.busy} label={deleting?.busy ? "Deleting…" : "Delete"} style={s.half}
              onPress={async () => { setDeleting({ busy: true, error: null }); const err = await onDeleteAccount(); if (err) setDeleting({ busy: false, error: err }); }} />
            <InkButton testID="keep-it" variant="ghost" disabled={!!deleting?.busy} label="Keep it" onPress={() => setDeleting(null)} style={s.half} />
          </View>
        </InkSheet>
      )}
    </View>
  );
};
