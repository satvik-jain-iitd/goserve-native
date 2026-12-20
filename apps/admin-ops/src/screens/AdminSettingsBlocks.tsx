// Port of the Settings blocks in web origin/main:app/src/screens/AdminNumbers.tsx (ac13c7ab):
// SwapSettings (fees), PaymentSettings, EarlyFriendSettings, RiderAppSettings, PhoneCodeSetting, HandoverCodesSetting, SupportSettings.
// Each opens from its own row in Settings. A switch saves at once; a typed value saves on its button.
import React, { useState } from "react";
import { View, Text, TextInput, Switch, TouchableOpacity, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { RUPEE, rs } from "@goserve/shared-utils";
import { shownEmail } from "@goserve/ui-components";
import {
  MAX_FEE_RUPEES, INC_MIN, INC_MAX, INC_STEP, MIN_DAYS, MAX_DAYS,
  feeProblem, swapPctProblem, amountProblem, supportPhoneProblem, showPhone,
  readSettings, saveSettings, saveAndSend, setPayMethodLive, type DoorMethod, type Stamp,
} from "../lib/settings";

const now = () => new Date().toISOString();
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
const by = (st?: Stamp) => (st ? `set by ${shownEmail(st.by) ?? "the system"}, ${when(st.at)}` : "set by the system");

const Row: React.FC<{ title: string; sub?: string; mono?: boolean; children?: React.ReactNode }> = ({ title, sub, mono, children }) => (
  <View style={s.row}>
    <View style={s.label}><Text style={s.title}>{title}</Text>{sub ? <Text style={[s.sub, mono && s.mono]}>{sub}</Text> : null}</View>
    {children}
  </View>
);
const Sw: React.FC<{ id: string; label: string; value: boolean; disabled?: boolean; onChange: (v: boolean) => void }> = ({ id, label, value, disabled, onChange }) => (
  <Switch testID={id} accessibilityLabel={label} value={value} disabled={disabled} onValueChange={onChange} trackColor={{ false: Palette.border, true: Palette.forestGreen }} thumbColor={Palette.white} {...({ activeThumbColor: Palette.white } as object)} />
);
const Btn: React.FC<{ label: string; a11y?: string; ghost?: boolean; disabled?: boolean; onPress: () => void }> = ({ label, a11y, ghost, disabled, onPress }) => (
  <TouchableOpacity style={[s.btn, ghost ? s.ghost : s.fill, disabled && s.off]} disabled={disabled} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label} accessibilityState={{ disabled: !!disabled }}>
    <Text style={ghost ? s.ghostText : s.fillText}>{label}</Text>
  </TouchableOpacity>
);
const Num: React.FC<{ value: string; label: string; onChange: (t: string) => void; disabled?: boolean }> = ({ value, label, onChange, disabled }) => (
  <TextInput style={s.pct} keyboardType="number-pad" value={value} editable={!disabled} onChangeText={onChange} accessibilityLabel={label} />
);
const Foot: React.FC<{ children: React.ReactNode }> = ({ children }) => <Text style={s.foot}>{children}</Text>;
const Err: React.FC<{ line: string | null }> = ({ line }) => (line ? <Text style={s.error} accessibilityRole="alert">{line}</Text> : null);
const Stepper: React.FC<{ value: string; less: string; more: string; canLess: boolean; canMore: boolean; onLess: () => void; onMore: () => void; id: string }> = (p) => (
  <View style={s.stepper}>
    <TouchableOpacity style={[s.stepBtn, !p.canLess && s.off]} disabled={!p.canLess} onPress={p.onLess} accessibilityRole="button" accessibilityLabel={p.less}><Text style={s.stepSign}>−</Text></TouchableOpacity>
    <Text style={s.stepValue} testID={p.id}>{p.value}</Text>
    <TouchableOpacity style={[s.stepBtn, !p.canMore && s.off]} disabled={!p.canMore} onPress={p.onMore} accessibilityRole="button" accessibilityLabel={p.more}><Text style={s.stepSign}>+</Text></TouchableOpacity>
  </View>
);

/** Fees and discounts: the delivery fee and the sold-out swap discount. */
export function SwapSettings() {
  const [st, setSt] = useState(readSettings);
  const [feeText, setFeeText] = useState(String(st.fee));
  const [text, setText] = useState(String(st.swapPct));
  const [feeLine, setFeeLine] = useState<string | null>(null);
  const [line, setLine] = useState<string | null>(null);
  const saveFee = () => { const p = feeProblem(feeText); if (p) return setFeeLine(p); setFeeLine(null); saveAndSend({ fee: Number(feeText) }, now(), setSt, setFeeLine); };
  const save = () => { const p = swapPctProblem(text); if (p) return setLine(p); setLine(null); saveAndSend({ swapPct: Number(text) }, now(), setSt, setLine); };
  return (
    <View accessibilityLabel="Settings">
      <Text style={s.h2} accessibilityRole="header">Settings</Text>
      <Row title="Delivery fee" sub={`Rupees on every order · 0 to ${MAX_FEE_RUPEES}`} mono>
        <View style={s.inline}><Text style={s.mono}>{RUPEE}</Text><Num value={feeText} label="Delivery fee, rupees" onChange={(t) => { setFeeText(t); setFeeLine(null); }} /><Btn label="Save" a11y="Save delivery fee" onPress={saveFee} /></View>
      </Row>
      <Foot>Now {rs(st.fee)} · {by(st.stamps.fee)}</Foot>
      <Err line={feeLine} />
      <Row title="Sold-out swap discount" sub="% off the new item, paid by us · 0 to 50" mono>
        <View style={s.inline}><Num value={text} label="Sold-out swap discount, percent" onChange={(t) => { setText(t); setLine(null); }} /><Text style={s.mono}>%</Text><Btn label="Save" a11y="Save swap discount" onPress={save} /></View>
      </Row>
      <Foot>Now {st.swapPct}% · {by(st.stamps.swapPct)}</Foot>
      <Err line={line} />
    </View>
  );
}

/** The ways to pay at the door, and the UPI QR the rider shows. One way always stays on. */
export function PaymentSettings() {
  const [st, setSt] = useState(readSettings);
  const [line, setLine] = useState<string | null>(null);
  const flip = (m: DoorMethod, on: boolean) => { void setPayMethodLive(m, on, now()).then((a) => { setLine("line" in a ? a.line : null); setSt(readSettings()); }); };
  return (
    <View accessibilityLabel="Payment methods">
      <Text style={s.h2} accessibilityRole="header">Payment methods</Text>
      <Row title="Cash at the door"><Sw id="pay-cash" label="Cash at the door" value={st.methods.includes("cash")} onChange={(v) => flip("cash", v)} /></Row>
      <Row title="UPI at the door" sub={!st.qr ? "Customers see it once a QR is uploaded." : undefined}><Sw id="pay-upi_door" label="UPI at the door" value={st.methods.includes("upi_door")} onChange={(v) => flip("upi_door", v)} /></Row>
      <Row title="UPI QR" sub={st.qr ? `Your QR · ${by(st.stamps.qr)}` : "No QR yet. Riders cannot take UPI."}>
        {/* ponytail: no image picker in native yet (web uploads a picture here), so Change cannot be tapped. */}
        <Btn label="Change" a11y="Change the UPI QR" ghost disabled onPress={() => undefined} />
      </Row>
      <Err line={line} />
      <Text style={s.kicker}>Not set up yet</Text>
      <View style={s.plainRow}><Text style={s.plain}>UPI online</Text></View>
      <View style={s.plainRow}><Text style={s.plain}>Card online</Text></View>
      {st.stamps.methods && <Foot>Last changed by {shownEmail(st.stamps.methods.by) ?? "the system"}, {when(st.stamps.methods.at)}</Foot>}
    </View>
  );
}

/** The early-friend offer, on or off, and its amount. Off is the default. */
export function EarlyFriendSettings() {
  const [st, setSt] = useState(readSettings);
  const [text, setText] = useState(String(st.earlyAmount));
  const [line, setLine] = useState<string | null>(null);
  const save = (on: boolean, amountText: string) => {
    const amount = !on && st.earlyOn ? String(st.earlyAmount) : amountText; // turning off never waits on the amount box
    const p = amountProblem(amount);
    if (p) return setLine(p);
    setLine(null); saveAndSend({ earlyOn: on, earlyAmount: Number(amount) }, now(), setSt, setLine);
  };
  return (
    <View accessibilityLabel="Early friend offer">
      <Text style={s.h2} accessibilityRole="header">Early friend offer</Text>
      <Row title="Give the early friend offer" sub="Off: the normal menu price. Promises already given are dropped."><Sw id="early-on" label="Give the early friend offer" value={st.earlyOn} onChange={(v) => save(v, text)} /></Row>
      <Row title="Amount off the first order" sub="Rupees · 10 to 500" mono>
        <View style={s.inline}><Text style={s.mono}>{RUPEE}</Text><Num value={text} label="Early friend amount, rupees" onChange={(t) => { setText(t); setLine(null); }} /><Btn label="Set amount" onPress={() => save(st.earlyOn, text)} /></View>
      </Row>
      <Foot>Now {st.earlyOn ? `on, ${rs(st.earlyAmount)}` : "off"} · {by(st.stamps.earlyOn ?? st.stamps.earlyAmount)}</Foot>
      <Err line={line} />
    </View>
  );
}

/** Rider app: past days on Today, the incentive switch and, while it is on, the amount for each delivery. */
export function RiderAppSettings() {
  const [st, setSt] = useState(readSettings);
  const [line, setLine] = useState<string | null>(null);
  const put = (c: Parameters<typeof saveSettings>[0]) => saveAndSend(c, now(), setSt, setLine);
  const last = [st.stamps.pastDays, st.stamps.incentiveOn, st.stamps.incentive].filter((x): x is Stamp => !!x).sort((a, b) => b.at.localeCompare(a.at))[0];
  return (
    <View accessibilityLabel="Rider app">
      <Text style={s.h2} accessibilityRole="header">Rider app</Text>
      <Row title="Past days on Today" sub="0 means today only" mono>
        <Stepper id="past-days" value={String(st.pastDays)} less="Fewer past days" more="More past days" canLess={st.pastDays > MIN_DAYS} canMore={st.pastDays < MAX_DAYS} onLess={() => put({ pastDays: st.pastDays - 1 })} onMore={() => put({ pastDays: st.pastDays + 1 })} />
      </Row>
      <Row title="Incentive" sub="The rider sees it on Today" mono><Sw id="incentive-on" label="Incentive" value={st.incentiveOn} onChange={(v) => put({ incentiveOn: v })} /></Row>
      {st.incentiveOn && (
        <Row title="For each delivery" sub="Paid with the salary" mono>
          <Stepper id="incentive-amount" value={rs(st.incentive)} less="Less incentive" more="More incentive" canLess={st.incentive > INC_MIN} canMore={st.incentive < INC_MAX} onLess={() => put({ incentive: st.incentive - INC_STEP })} onMore={() => put({ incentive: st.incentive + INC_STEP })} />
        </Row>
      )}
      {last && <Foot>Last changed by {shownEmail(last.by) ?? "the system"}, {when(last.at)}</Foot>}
      <Err line={line} />
    </View>
  );
}

// The phone and email code login switches, web origin/main:app/src/screens/AdminNumbers.tsx:263-267 (LOGIN_ROWS).
// H3: the old fixed line "Off until one is live" said off while the switch could be on. Each row now says what it needs, true in both states.
export const LOGIN_ROWS = [
  { id: "otp-login", key: "otpLogin", title: "Phone code login", sub: "Sign in with a code to the mobile number. Needs an SMS sender or the test code." },
  { id: "email-login", key: "emailLogin", title: "Email code login", sub: "Sign in with a code sent by email. Needs a mail sender first." },
] as const;
export function PhoneCodeSetting() {
  const [st, setSt] = useState(readSettings);
  const [line, setLine] = useState<string | null>(null);
  return (
    <View accessibilityLabel="Login">
      <Text style={s.h2} accessibilityRole="header">Login</Text>
      {LOGIN_ROWS.map((r) => (
        <Row key={r.id} title={r.title} sub={r.sub}><Sw id={r.id} label={r.title} value={st[r.key]} onChange={(v) => saveAndSend({ [r.key]: v }, now(), setSt, setLine)} /></Row>
      ))}
      <Err line={line} />
    </View>
  );
}

/** The two hand-over code switches. Each works alone; off means the app works as today. */
export function HandoverCodesSetting() {
  const [st, setSt] = useState(readSettings);
  const [line, setLine] = useState<string | null>(null);
  return (
    <View accessibilityLabel="Handover codes">
      <Text style={s.h2} accessibilityRole="header">Handover codes</Text>
      <Row title="Kitchen handoff code" sub="The rider tells the cook a code at pick up. Off: the rider taps Picked up, as today."><Sw id="handover-kitchen" label="Kitchen handoff code" value={st.handoverKitchen} onChange={(v) => saveAndSend({ handoverKitchen: v }, now(), setSt, setLine)} /></Row>
      <Row title="Customer handoff code" sub="The customer tells the rider a code at the door. Off: the rider marks Delivered, as today."><Sw id="handover-customer" label="Customer handoff code" value={st.handoverCustomer} onChange={(v) => saveAndSend({ handoverCustomer: v }, now(), setSt, setLine)} /></Row>
      <Err line={line} />
    </View>
  );
}

/** The support phone customers call. An empty Save clears it. */
export function SupportSettings() {
  const [st, setSt] = useState(readSettings);
  const [text, setText] = useState(st.supportPhone ? showPhone(st.supportPhone) : "");
  const [line, setLine] = useState<string | null>(null);
  const save = () => { const p = supportPhoneProblem(text); if (p) return setLine(p); setLine(null); saveAndSend({ supportPhone: text.replace(/ /g, "") || null }, now(), setSt, setLine); };
  return (
    <View accessibilityLabel="Support">
      <Text style={s.h2} accessibilityRole="header">Support</Text>
      <Text style={s.fieldLabel}>Support phone</Text>
      <TextInput style={s.input} keyboardType="phone-pad" value={text} onChangeText={(t) => { setText(t); setLine(null); }} accessibilityLabel="Support phone" testID="support-phone" />
      <Text style={s.note}>Customers call this number. 10 digits.</Text>
      <View style={s.acts}><Btn label="Save" a11y="Save support phone" onPress={save} /></View>
      <Foot>{st.supportPhone ? `Now ${showPhone(st.supportPhone)} · ${by(st.stamps.supportPhone)}` : "Not set yet."}</Foot>
      <Err line={line} />
    </View>
  );
}

const s = StyleSheet.create({
  h2: { ...Typography.titleMedium, color: Palette.ink, marginBottom: Spacing.sm },
  row: { flexDirection: "row", alignItems: "center", minHeight: 64, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.border, gap: Spacing.md },
  label: { flex: 1 },
  title: { ...Typography.bodyMedium, color: Palette.ink, fontWeight: "700" },
  sub: { ...Typography.bodySmall, color: Palette.muted, marginTop: 2 },
  mono: { fontFamily: FontFamilies.mono, fontSize: 13, lineHeight: 20, color: Palette.ink },
  inline: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  pct: { width: 64, height: 48, borderWidth: 1, borderColor: Palette.forestGreen, borderRadius: Radius.sm, paddingHorizontal: Spacing.sm, textAlign: "center", fontFamily: FontFamilies.mono, fontSize: 16, color: Palette.ink, backgroundColor: Palette.surface },
  btn: { minHeight: 48, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: Spacing.base },
  fill: { backgroundColor: Palette.forestGreen },
  fillText: { ...Typography.bodyMedium, color: Palette.white },
  ghost: { borderWidth: 1, borderColor: Palette.forestGreen, backgroundColor: Palette.surface },
  ghostText: { ...Typography.bodyMedium, color: Palette.forestGreen },
  off: { opacity: 0.4 },
  foot: { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 18, color: Palette.muted, marginTop: Spacing.sm },
  error: { ...Typography.bodyMedium, color: Palette.error, marginTop: Spacing.sm },
  kicker: { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 18, color: Palette.muted, marginTop: Spacing.lg },
  plainRow: { minHeight: 48, justifyContent: "center", borderBottomWidth: 1, borderBottomColor: Palette.border },
  plain: { ...Typography.bodyMedium, color: Palette.muted },
  stepper: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: Palette.muted, borderRadius: Radius.sm, backgroundColor: Palette.surface },
  stepBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  stepSign: { fontSize: 20, lineHeight: 24, color: Palette.ink },
  stepValue: { minWidth: 56, textAlign: "center", fontFamily: FontFamilies.mono, fontSize: 16, lineHeight: 22, color: Palette.ink },
  fieldLabel: { ...Typography.bodySmall, color: Palette.ink, marginBottom: Spacing.xs },
  input: { height: 48, borderWidth: 1, borderColor: Palette.forestGreen, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, fontFamily: FontFamilies.mono, fontSize: 16, color: Palette.ink, backgroundColor: Palette.surface },
  note: { ...Typography.bodySmall, color: Palette.muted, marginTop: Spacing.xs },
  acts: { marginTop: Spacing.md },
});
