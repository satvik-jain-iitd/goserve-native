// "You": port of origin/main:app/src/screens/AccountScreen.tsx (web ac13c7ab). Same sections, same words, same order.
// Data in via props, taps out via callbacks. No network and no auth here.
import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Switch, Image, Modal, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import SignIn from "./SignIn";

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
}

export const buildLabel = (build: string | undefined): string => `Build ${build && build !== "dev" ? build.slice(0, 7) : "dev"}`;

const alertsLine = (a: AccountScreenProps["alerts"]): string =>
  a === "none" ? "Blocked in your phone settings. Settings › Notifications › GoServe, then come back." : a === "on" ? "On for this phone" : a === "off" ? "Off for this phone" : "";

export const AccountScreen: React.FC<AccountScreenProps> = ({
  name, phone, address, photo, email, onName, onPhone, alerts, onAlerts, alertsError, live, onForget, onDeleteAccount,
  onMenu, onAddresses, onOrders, signedInName, signInError, onContinueWithGoogle, onSignOut, onFeedback, onPrivacy, onTerms,
  look: lookProp, onLook, build,
}) => {
  const insets = useSafeAreaInsets();
  const [photoBad, setPhotoBad] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ name, phone });   // Edit opens a draft; Save applies it, Cancel drops it
  const [lookOwn, setLookOwn] = useState<Look>("day");
  const look = lookProp ?? lookOwn;
  const [signingOut, setSigningOut] = useState(false);
  const [deleting, setDeleting] = useState<null | { busy: boolean; error: string | null }>(null);
  const pick = (t: Look) => { setLookOwn(t); onLook?.(t); };
  const arrow = <Text style={styles.go}>›</Text>;

  return (
    <View style={[styles.page, { paddingTop: insets.top + 12 }]} testID="account-screen" accessibilityLabel="You">
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.top}>
          <Pressable testID="back" accessibilityRole="button" accessibilityLabel="Back" onPress={onMenu} style={styles.back}>
            <GoIcon.Back size={22} color={Palette.ink} />
          </Pressable>
          <Text accessibilityRole="header" style={styles.h1}>You</Text>
        </View>

        {live && (
          <Pressable testID="live" accessibilityRole="button" onPress={live.onOpen} style={styles.live}>
            <Text style={styles.tag}>{live.label}</Text>
            <Text style={styles.liveNo}>No. {live.no}</Text>
            {arrow}
          </Pressable>
        )}

        <View style={styles.cards}>
          <View style={[styles.card, styles.lime]} testID="account" accessibilityLabel="Delivery details">
            <View style={styles.head}>
              <View style={styles.photo}>
                {photo && !photoBad
                  ? <Image source={{ uri: photo }} style={styles.photoImg} onError={() => setPhotoBad(true)} />
                  : <Text style={styles.initial}>{name.trim().charAt(0).toUpperCase() || "·"}</Text>}
              </View>
              <View style={styles.who}>
                <Text style={styles.h2} numberOfLines={1}>{name.trim() || "You"}</Text>
                <Text style={styles.whoSub} numberOfLines={1}>{[phone, email].filter(Boolean).join(" · ") || "No details saved yet"}</Text>
              </View>
              {!editing && (
                <Pressable testID="edit" accessibilityRole="button" accessibilityLabel="Edit delivery details" style={styles.linkTap}
                  onPress={() => { setDraft({ name, phone }); setEditing(true); }}>
                  <Text style={styles.link}>Edit</Text>
                </Pressable>
              )}
            </View>
            {editing && (
              <View style={styles.form}>
                <Text style={styles.label}>Your name</Text>
                <TextInput testID="acc-name" accessibilityLabel="Your name" style={styles.input} value={draft.name} maxLength={80}
                  onChangeText={(v) => setDraft({ ...draft, name: v })} />
                <Text style={styles.label}>Phone</Text>
                <TextInput testID="acc-phone" accessibilityLabel="Phone" style={[styles.input, styles.mono]} keyboardType="number-pad" maxLength={10}
                  value={draft.phone} onChangeText={(v) => setDraft({ ...draft, phone: v.replace(/\D/g, "") })} />
              </View>
            )}
            {/* Web's PlaceRow. Web can show "<n> km from your current location" here; the customer never sees km, so it is always "Serving at". */}
            <View style={styles.place} accessibilityLabel="Serving at">
              <View style={styles.placeWords}>
                <Text style={styles.small}>Serving at</Text>
                <Text style={styles.placeText}>{address.trim() || "Not set yet"}</Text>
              </View>
              <Pressable testID="change-address" accessibilityRole="button" accessibilityLabel="Change address" onPress={onAddresses} style={styles.linkTap}>
                <Text style={styles.link}>Change</Text>
              </Pressable>
            </View>
          </View>

          <SignIn name={signedInName} error={signInError} onContinueWithGoogle={onContinueWithGoogle} onSignOut={onSignOut} />

          <View style={styles.card}>
            <Pressable testID="saved-addresses" accessibilityRole="button" onPress={onAddresses} style={styles.row}><Text style={styles.rowText}>Saved addresses</Text>{arrow}</Pressable>
            <Pressable testID="your-orders" accessibilityRole="button" onPress={onOrders} style={styles.row}><Text style={styles.rowText}>Your orders</Text>{arrow}</Pressable>
          </View>

          <View style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowLabel}>
                <Text style={styles.rowStrong}>Order alerts</Text>
                {alertsLine(alerts) ? <Text style={styles.rowSub}>{alertsLine(alerts)}</Text> : null}
              </View>
              <Switch testID="alerts" accessibilityLabel="Order alerts" value={alerts === "on"} disabled={alerts === "none"} onValueChange={onAlerts}
                trackColor={{ false: Palette.outlineVariant, true: Palette.primary }} />
            </View>
            {alertsError ? <Text accessibilityRole="alert" style={styles.error}>{alertsError}</Text> : null}
            <View style={styles.look} accessibilityLabel="Look">
              <Text style={styles.small}>Look</Text>
              {/* ponytail: Day and Night only remember the pick here; the app has no theme switch yet (screens read the day Palette). */}
              <View style={styles.pair}>
                {(["day", "night"] as const).map((t) => (
                  <Pressable key={t} testID={`look-${t}`} accessibilityRole="button" accessibilityState={{ selected: look === t }} onPress={() => pick(t)}
                    style={[styles.chip, look === t && styles.chipOn]}>
                    <Text style={[styles.chipText, look === t && styles.chipTextOn]}>{t === "day" ? "Day" : "Night"}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Pressable testID="feedback" accessibilityRole="button" onPress={() => { onMenu(); onFeedback(); }} style={styles.row}>
              <View style={styles.rowLabel}>
                <Text style={styles.rowStrong}>Send feedback</Text>
                <Text style={styles.rowSub}>Two lines is enough. We read every note.</Text>
              </View>
              {arrow}
            </Pressable>
          </View>

          <View style={[styles.card, styles.risky]}>
            <Pressable testID="sign-out" accessibilityRole="button" onPress={() => setSigningOut(true)} style={styles.row}><Text style={[styles.rowText, styles.riskyText]}>Sign out of this phone</Text></Pressable>
            <Pressable testID="delete-account" accessibilityRole="button" onPress={() => setDeleting({ busy: false, error: null })} style={styles.row}><Text style={[styles.rowText, styles.riskyText]}>Delete my account</Text></Pressable>
          </View>

          <View style={styles.legalRow}>
            <Pressable testID="privacy" accessibilityRole="link" onPress={onPrivacy} style={styles.legalTap}><Text style={[styles.legal, styles.legalLink]}>Privacy</Text></Pressable>
            <Text style={styles.legal}> · </Text>
            <Pressable testID="terms" accessibilityRole="link" onPress={onTerms} style={styles.legalTap}><Text style={[styles.legal, styles.legalLink]}>Terms</Text></Pressable>
          </View>
          <Text style={styles.legal}>{buildLabel(build)}</Text>
        </View>
      </ScrollView>

      {editing && (   /* the answers sit in a bar at the bottom of the page, Cancel left and Save last, right */
        <View style={styles.editBar}>
          <View style={styles.pair}>
            <Pressable testID="edit-cancel" accessibilityRole="button" onPress={() => setEditing(false)} style={[styles.btn, styles.ghost]}><Text style={styles.ghostText}>Cancel</Text></Pressable>
            <Pressable testID="edit-save" accessibilityRole="button" onPress={() => { onName(draft.name); onPhone(draft.phone); setEditing(false); }} style={styles.btn}><Text style={styles.btnText}>Save</Text></Pressable>
          </View>
        </View>
      )}

      <Modal transparent animationType="slide" visible={signingOut} onRequestClose={() => setSigningOut(false)}>
        <Pressable style={styles.sheetBack} onPress={() => setSigningOut(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: Math.max(24, insets.bottom) }]} accessibilityLabel="Sign out of this phone?" onPress={() => {}}>
            <Text accessibilityRole="header" style={styles.h2}>Sign out of this phone?</Text>
            <Text style={styles.sheetBody}>This phone forgets your details. Your orders stay in your account.</Text>
            <View style={styles.pair}>
              <Pressable testID="stay-signed-in" accessibilityRole="button" onPress={() => setSigningOut(false)} style={[styles.btn, styles.ghost]}><Text style={styles.ghostText}>Stay signed in</Text></Pressable>
              <Pressable testID="sign-out-confirm" accessibilityRole="button" onPress={() => { setSigningOut(false); onForget(); }} style={styles.btn}><Text style={styles.btnText}>Sign out</Text></Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal transparent animationType="slide" visible={deleting !== null} onRequestClose={() => setDeleting(null)}>
        <View style={styles.sheetBack}>
          <View style={[styles.sheet, { paddingBottom: Math.max(24, insets.bottom) }]} accessibilityLabel="Delete your account?">
            <Text accessibilityRole="header" style={styles.h2}>Delete your account?</Text>
            <Text style={styles.sheetBody}>Your orders, saved details and Google link are deleted. This cannot be undone.</Text>
            {deleting?.error ? <Text accessibilityRole="alert" style={styles.error}>{deleting.error}</Text> : null}
            <View style={styles.pair}>   {/* red Delete left, Keep it last on the right */}
              <Pressable testID="delete-confirm" accessibilityRole="button" disabled={deleting?.busy} style={[styles.btn, styles.danger]}
                onPress={async () => { setDeleting({ busy: true, error: null }); const err = await onDeleteAccount(); if (err) setDeleting({ busy: false, error: err }); }}>
                <Text style={styles.btnText}>{deleting?.busy ? "Deleting…" : "Delete"}</Text>
              </Pressable>
              <Pressable testID="keep-it" accessibilityRole="button" disabled={deleting?.busy} onPress={() => setDeleting(null)} style={[styles.btn, styles.ghost]}><Text style={styles.ghostText}>Keep it</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const line = Palette.outlineVariant;
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Palette.background },
  scroll: { paddingHorizontal: Spacing.base, paddingBottom: Spacing.lg },
  top: { flexDirection: "row", alignItems: "center", gap: Spacing.md, marginBottom: Spacing.base },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: -Spacing.md },
  h1: { fontFamily: FontFamilies.display, fontSize: 22, letterSpacing: -0.4, color: Palette.ink },
  live: { flexDirection: "row", alignItems: "center", gap: Spacing.md, minHeight: 48, marginBottom: Spacing.md, paddingLeft: Spacing.sm, paddingRight: Spacing.md, borderWidth: 1, borderColor: line, borderRadius: Radius.sm, backgroundColor: Palette.surface },
  tag: { paddingVertical: 3, paddingHorizontal: Spacing.sm, backgroundColor: Palette.statusCookingBg, color: Palette.statusCooking, fontFamily: FontFamilies.display, fontSize: 12, letterSpacing: 0.7 },
  liveNo: { flex: 1, fontFamily: FontFamilies.mono, fontSize: 13, color: Palette.ink },
  go: { color: Palette.primary, fontSize: 20, lineHeight: 22 },
  cards: { gap: Spacing.md },
  card: { paddingVertical: Spacing.xs, paddingHorizontal: Spacing.base, borderWidth: 1, borderColor: line, borderRadius: Radius.md, backgroundColor: Palette.surface },
  lime: { padding: Spacing.base, backgroundColor: Palette.accentLimeSoft },
  risky: { marginTop: Spacing.md },
  riskyText: { color: Palette.error },
  head: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  photo: { width: 48, height: 48, borderRadius: Radius.pill, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: Palette.primary },   // a photo circle is not a button
  photoImg: { width: 48, height: 48 },
  initial: { color: Palette.onPrimary, fontFamily: FontFamilies.display, fontSize: 20 },
  who: { flex: 1, minWidth: 0, gap: 2 },
  h2: { fontFamily: FontFamilies.display, fontSize: 22, lineHeight: 26, letterSpacing: -0.4, color: Palette.ink },
  whoSub: { fontFamily: FontFamilies.mono, fontSize: 13, color: Palette.ink },
  linkTap: { minWidth: 44, minHeight: 44, alignItems: "flex-end", justifyContent: "center" },
  link: { fontFamily: FontFamilies.bodyBold, fontSize: 16, color: Palette.ink, textDecorationLine: "underline" },
  form: { marginTop: Spacing.md, gap: Spacing.xs },
  label: { fontFamily: FontFamilies.bodyMedium, fontSize: 14, color: Palette.ink, marginTop: Spacing.sm },
  input: { minHeight: 48, paddingHorizontal: Spacing.md, borderWidth: 1, borderColor: Palette.outline, borderRadius: Radius.sm, backgroundColor: Palette.accentLimeSoft, fontFamily: FontFamilies.body, fontSize: 16, color: Palette.ink },
  mono: { fontFamily: FontFamilies.mono },
  place: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: Spacing.md, marginTop: Spacing.md },
  placeWords: { flex: 1, gap: 2 },
  small: { fontFamily: FontFamilies.mono, fontSize: 13, color: Palette.textMuted },
  placeText: { fontFamily: FontFamilies.body, fontSize: 16, color: Palette.ink },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: Spacing.md, minHeight: 52 },
  rowText: { fontFamily: FontFamilies.body, fontSize: 16, color: Palette.ink },
  rowLabel: { flex: 1, gap: 2, paddingVertical: Spacing.sm },
  rowStrong: { fontFamily: FontFamilies.bodyBold, fontSize: 16, color: Palette.ink },
  rowSub: { fontFamily: FontFamilies.body, fontSize: 14, color: Palette.textMuted },
  error: { fontFamily: FontFamilies.body, fontSize: 14, color: Palette.error, marginBottom: Spacing.sm },
  look: { gap: Spacing.sm, paddingVertical: Spacing.base },
  pair: { flexDirection: "row", gap: Spacing.md },
  chip: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: Palette.outline, borderRadius: Radius.sm },
  chipOn: { backgroundColor: Palette.primary },
  chipText: { fontFamily: FontFamilies.bodyMedium, fontSize: 16, color: Palette.ink },
  chipTextOn: { color: Palette.onPrimary },
  legalRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: Spacing.sm },
  legalTap: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  legal: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.textMuted, textAlign: "center" },
  legalLink: { textDecorationLine: "underline" },
  editBar: { paddingTop: Spacing.md, paddingHorizontal: Spacing.base, paddingBottom: Spacing.lg, backgroundColor: Palette.background, borderTopWidth: 1, borderTopColor: line },
  btn: { flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center", paddingHorizontal: Spacing.md, borderWidth: 1, borderColor: Palette.primary, borderRadius: Radius.sm, backgroundColor: Palette.primary },
  btnText: { fontFamily: FontFamilies.bodyBold, fontSize: 17, color: Palette.onPrimary },
  ghost: { backgroundColor: "transparent" },
  ghostText: { fontFamily: FontFamilies.bodyBold, fontSize: 17, color: Palette.primary },
  danger: { backgroundColor: Palette.error, borderColor: Palette.error },
  sheetBack: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  sheet: { gap: Spacing.md, padding: Spacing.base, backgroundColor: Palette.surface, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md },
  sheetBody: { fontFamily: FontFamilies.body, fontSize: 16, lineHeight: 22, color: Palette.ink },
});
