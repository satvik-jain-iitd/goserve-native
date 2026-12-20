// The sign-in steps on the welcome page: port of web origin/main:app/src/screens/OtpSheet.tsx at 62d2cf4 (steps mobile,
// code, email and password), parity pass 1 (states signin-number, signin-code, signin-email, signin-password, measured
// as a phone draws them). Each step sits in web's WelcomeFrame: the title, the field or the six boxes, one line that
// keeps its room (rule 23), and the buttons at the slip's foot: Other ways to sign in, then the main one, last.
// Owner rule over web: a tapped field's own border turns the brand colour (2 px), as web's (rule 15).
import React, { useEffect, useRef, useState } from "react";
import { BackHandler, View, Text, TextInput, Pressable, type TextStyle, type ViewStyle } from "react-native";
import { InkButton, InkRest, InkWelcomeFrame, inkType, restStyle, useInk, type InkTokens } from "@goserve/ui-components";
import { apiClient, liveAuth } from "@goserve/api-client";
import { readSmsCode, stopSmsCode } from "@goserve/native-sms-code";

export type OtpResult = { ok: true } | { ok: false; error: string; message: string };
export type OtpFail = OtpResult & { ok: false };
export type EmailState = "new" | "password" | "google";
/** What the steps ask the server (web lib/otp.ts). */
export interface SignInApi {
  sendCode: (phone: string) => Promise<OtpResult>;
  verifyCode: (phone: string, code: string) => Promise<OtpResult>;
  emailState: (email: string) => Promise<{ ok: true; state: EmailState } | OtpFail>;
  emailSignUp: (email: string, password: string) => Promise<OtpResult>;
  emailSignIn: (email: string, password: string) => Promise<OtpResult>;
}
const soon = <T,>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(v), 400));
// The stand-in for picture builds and builds with no server: every send, code and password passes, and every email is new.
// The live steps are liveSignIn below.
export const mockSignIn: SignInApi = {
  sendCode: () => soon({ ok: true }), verifyCode: () => soon({ ok: true }),
  emailState: () => soon({ ok: true as const, state: "new" as const }), emailSignUp: () => soon({ ok: true }), emailSignIn: () => soon({ ok: true }),
};

const RESEND_S = 30;
const MIN_PW = 8;
const GOOGLE_EMAIL: OtpFail = { ok: false, error: "google", message: "This email signs in with Google. Tap Other ways to sign in, then Google." };
const digitsOf = (s: string) => s.replace(/\D/g, "");
/** Web lib/otp.ts: +91, 0091 or a trunk 0 in front of the ten digits goes. */
export const cleanPhone = (s: string): string => { let d = digitsOf(s); if (d.length > 10) d = d.replace(/^(0091|91|0)/, ""); return d.slice(0, 10); };
export const isMobile = (d: string) => /^[6-9]\d{9}$/.test(d);
export const showPhone = (d: string) => `+91 ${d}`;   // ten digits together, never split
export const cleanEmail = (s: string) => s.trim().toLowerCase();
export const isEmail = (s: string) => s.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(s);
export const cleanCode = (s: string) => digitsOf(s).slice(0, 6);
/** Web f02209a8 (CR-0014): the boxes after a key, a paste or the SMS's code in box i. check: all six are filled, so the code is
 *  checked at once, as a tap on Verify would. focus: the next box for the cursor, null when the keyboard closes or stays. */
export const typeCode = (latest: string[], i: number, value: string): { next: string[]; check: boolean; focus: number | null } => {
  const only = cleanCode(value);
  const next = [...latest];
  if (!only) { next[i] = ""; return { next, check: false, focus: null }; }
  only.slice(0, 6 - i).split("").forEach((c, k) => { next[i + k] = c; });   // a paste or the phone's autofill fills the boxes after this one too
  const at = i + only.length;
  return { next, check: next.every(Boolean), focus: at < 6 ? at : null };
};

/** Web's numbers (ui.css 225 to 229, 473 to 476, 950, 1025, 1273 to 1289), as a phone draws them. */
export const stepsLayout = ({ color, size }: InkTokens) =>
  ({
    // .ui-welcome .ui-slip-body: 16 between parts; the buttons sit at the foot
    body: { flex: 1, gap: 16 },
    title: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, textAlign: "center", color: color.mdOnSurface },
    // .ui-welcome-sub: 8 under the title (web: -8 on the 16 gap); 14, muted
    sub: { marginTop: -8, ...inkType("body", 400, 14, 20.3), textAlign: "center", color: color.textMuted },
    field: { gap: 6 },
    label: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // .otp-phone.otp-box: 48 high, a 1 px line, corners 6, the surface; the words DM Mono 18 with 12 inside
    box: { height: 48, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, backgroundColor: color.mdSurface, justifyContent: "center" },
    boxOn: { borderWidth: 2, borderColor: color.mdPrimary },
    input: { height: 44, paddingHorizontal: 12, ...inkType("mono", 400, 18, 26.1), color: color.mdOnSurface },
    // .otp-boxes: six in a row, 8 apart, 56 high, 12 above; DM Mono 17, centred
    boxes: { flexDirection: "row", gap: 8, marginTop: 12 },
    digit: { flex: 1, minWidth: 0, height: 56, padding: 0, borderWidth: 1, borderColor: color.mdOutline, borderRadius: size.radiusS, backgroundColor: color.mdSurface, textAlign: "center", ...inkType("mono", 400, 17, 24.65), color: color.mdOnSurface },
    // .ui-code-row: one row, 44 high; the link 14 / 600 in the action colour, the wait 14 muted
    codeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 },
    link: { minHeight: 44, justifyContent: "center" },
    linkText: { ...inkType("body", 600, 14, 20.3), color: color.mdPrimary },
    wait: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    // .ui-signin-line: keeps one line of room (1.4 em) so a message never moves the rest
    line: { minHeight: 19.6, ...inkType("body", 400, 14, 20.3), textAlign: "center", color: color.textMuted },
    lineError: { ...inkType("body", 600, 14, 20.3), color: color.mdError },
    // .ui-pw-show: inside the box, 4 from its right, 44 high, 10 inside
    show: { position: "absolute", right: 4, top: 0, bottom: 0, paddingHorizontal: 10, justifyContent: "center" },
    // .ui-ways.ui-ways-end: at the foot, 12 apart
    foot: { marginTop: "auto", gap: 12 },
  }) as const;

/** Web CR-0015, CR-0021: the small links keep their look and reach 48 dp: the row's 44 plus 2 above and below; Show fills
 *  the box inside its 1 dp line (46) plus 1. The words are wider than 48, so the sides need nothing. */
export const linkHit = { top: 2, bottom: 2, left: 0, right: 0 } as const;
export const showHit = { top: 1, bottom: 1, left: 0, right: 0 } as const;

/** The email step's grey line (web 8028c403, CR-0018): left (or Next pressed) with a part email, it says what is missing. */
export const emailLine = (email1: string, left: boolean): string =>
  isEmail(email1) ? "" : email1 && left ? "Enter your full email, like name@example.com." : "Enter your email.";

export type SignInStep = "mobile" | "code" | "email" | "password";
/** Where Back goes from a step (web useBackCloses, CR-0019): the code to the number, the password to the email, the first step to the ways. */
export const backStep = (step: SignInStep): SignInStep | "ways" => (step === "code" ? "mobile" : step === "password" ? "email" : "ways");
/** What the steps wait for (web CR-0011, CR-0016, CR-0019, CR-0022): a code sent (Send code or Resend), a code checked, an email checked, a password checked. */
export type SignInBusy = null | "send" | "verify" | "email" | "password";
export interface SignInStepsProps {
  /** The way the customer picked on the welcome: mobile or email. */
  way: "mobile" | "email";
  /** Back to the ways (web: "Other ways to sign in"). */
  onWays: (email?: string) => void;
  /** The email typed before Other ways (CR-0023): Continue with email opens with it. */
  keptEmail?: string;
  /** Signed in: the phone for a code, null for an email. */
  onVerified: (phone: string | null) => void;
  api?: SignInApi;
  /** Where the steps open. The app never sets it; tests and previews do. */
  start?: { step?: SignInStep; phone?: string; email?: string; has?: EmailState; digits?: string; wait?: number; error?: OtpFail | null; busy?: SignInBusy };
}

/** The live steps (web lib/otp.ts on the test server), when the build has the server and is not a picture build. */
export const liveSignIn: SignInApi = {
  sendCode: liveAuth.sendCode, verifyCode: liveAuth.verifyCode, emailState: liveAuth.emailState, emailSignUp: liveAuth.emailSignUp, emailSignIn: liveAuth.emailSignIn,
};

export const SignInSteps: React.FC<SignInStepsProps> = ({ way, onWays, onVerified, api = apiClient.live ? liveSignIn : mockSignIn, start, keptEmail }) => {
  const { tokens } = useInk();
  const s = stepsLayout(tokens);
  const [step, setStep] = useState<SignInStep>(start?.step ?? way);
  const [phone, setPhone] = useState(start?.phone ?? "");
  const [email, setEmail] = useState(start?.email ?? keptEmail ?? "");
  const [has, setHas] = useState<EmailState>(start?.has ?? "new");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [digits, setDigitsState] = useState<string[]>(Array.from({ length: 6 }, (_, i) => start?.digits?.[i] ?? ""));
  const latest = useRef(digits);   // the latest boxes, also between renders: quick typing sends several keys before a render
  const setDigits = (d: string[]) => { latest.current = d; setDigitsState(d); };
  const [error, setError] = useState<OtpFail | null>(start?.error ?? null);
  const [busy, setBusyState] = useState<SignInBusy>(start?.busy ?? null);
  const busyNow = useRef<SignInBusy>(busy);   // read between renders: the sixth digit's check and a tap on Verify run one check (CR-0014)
  const setBusy = (b: SignInBusy) => { busyNow.current = b; setBusyState(b); };
  const [wait, setWait] = useState(start?.wait ?? (start?.step === "code" ? RESEND_S : 0));
  const [focus, setFocus] = useState<string | null>(null);
  const [left, setLeft] = useState(false);   // CR-0018: the email field was left, or Next pressed, with a part email
  const boxes = useRef<(React.ElementRef<typeof TextInput> | null)[]>([]);
  const inFlight = useRef(0);
  const [sent, setSent] = useState(0);
  const code = digits.join("");
  const email1 = cleanEmail(email);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setInterval(() => setWait((w) => Math.max(0, w - 1)), 1000);
    return () => clearInterval(t);
  }, [wait > 0]);   // eslint-disable-line react-hooks/exhaustive-deps

  // CR-0019 (web 8028c403): leaving a step drops the answer it waits for, so a late answer never opens the next step
  const back = () => {
    setError(null);
    inFlight.current++; setBusy(null);
    const to = backStep(step);
    if (to === "ways") return onWays(email);
    setPassword(""); setShown(false); setStep(to);
  };
  const backNow = useRef(back); backNow.current = back;
  useEffect(() => {   // the phone's Back on any sign-in step goes back one step
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { backNow.current(); return true; });
    return () => sub.remove();
  }, []);
  const send = async () => {
    if (busyNow.current) return;   // a double tap sends one code
    const me = ++inFlight.current;
    setBusy("send"); setError(null);
    const r = await api.sendCode(phone);
    if (me !== inFlight.current) return;
    setBusy(null);
    if (!r.ok) return setError(r);
    setDigits(Array(6).fill("")); setStep("code"); setWait(RESEND_S); setSent((n) => n + 1);
    setTimeout(() => boxes.current[0]?.focus(), 100);
  };
  const verify = async (c = code) => {
    if (busyNow.current || c.length !== 6) return;   // one check at a time
    const me = ++inFlight.current;
    setBusy("verify"); setError(null);
    const r = await api.verifyCode(phone, c);
    if (me !== inFlight.current) return;   // Back before the answer
    setBusy(null);
    if (r.ok) return onVerified(phone);
    setError(r);
    if (r.error === "wrong_code") { setDigits(Array(6).fill("")); boxes.current[0]?.focus(); }
    if (r.error === "code_expired") setWait(0);   // a true line, and Resend is awake at once
  };
  const checkEmail = async () => {
    if (busyNow.current) return;
    const me = ++inFlight.current;
    setBusy("email"); setError(null);
    const r = await api.emailState(email1);
    if (me !== inFlight.current) return;
    setBusy(null);
    if (!r.ok) return setError(r);
    if (r.state === "google") return setError(GOOGLE_EMAIL);
    setHas(r.state); setPassword(""); setShown(false); setStep("password");
  };
  const enter = async () => {
    if (busyNow.current || password.length < (has === "new" ? MIN_PW : 1)) return;
    const me = ++inFlight.current;
    setBusy("password"); setError(null);
    const r = has === "new" ? await api.emailSignUp(email1, password) : await api.emailSignIn(email1, password);
    if (me !== inFlight.current) return;
    setBusy(null);
    if (r.ok) return onVerified(null);
    setError(r);
  };
  // Native over web (build guide section 3): on Android, after each code sent, Google's sheet offers the SMS's code with one tap
  // (SMS User Consent, no SMS permission); it fills the boxes as the keyboard's offer does. The user still taps Verify, as on web.
  useEffect(() => {
    if (step !== "code" || sent === 0) return;
    let open = true;
    void readSmsCode().then((c) => { if (open && c) typeAt(0, c); });
    return () => { open = false; stopSmsCode(); };
  }, [step, sent]);   // eslint-disable-line react-hooks/exhaustive-deps
  const typeAt = (i: number, value: string) => {
    const t = typeCode(latest.current, i, value);
    setDigits(t.next);
    if (!cleanCode(value)) return;
    setError(null);
    if (t.focus !== null) boxes.current[t.focus]?.focus();
    else boxes.current[i]?.blur();   // after the sixth digit the keyboard closes by itself
    if (t.check) void verify(t.next.join(""));   // CR-0014: a failed check is never sent again by itself; Verify stays for a retry
  };

  // CR-0023: Other ways, from any step, goes to the welcome; the email is kept for Continue with email, the password goes
  const toWays = () => { setError(null); inFlight.current++; setBusy(null); onWays(email); };
  const others = <InkButton variant="ghost" label="Other ways to sign in" onPress={toWays} testID="signin-other-ways" resting={!!busy} />;
  const line = (words: string) => <Text accessibilityRole={error ? "alert" : undefined} accessibilityLiveRegion="polite" style={[s.line as TextStyle, error && s.lineError]}>{error ? error.message : words}</Text>;
  const box = (key: string, input: React.ReactNode, extra?: React.ReactNode) => <View style={[s.box as ViewStyle, focus === key && s.boxOn]}>{input}{extra}</View>;

  if (step === "mobile" || step === "email") {
    const ok = step === "mobile" ? isMobile(phone) : isEmail(email1);
    const go = () => { if (ok) void (step === "mobile" ? send() : checkEmail()); else if (step === "email" && email1) setLeft(true); };
    return (
      <InkWelcomeFrame testID={`signin-${step}`}>
        <View style={s.body as ViewStyle}>
          <Text accessibilityRole="header" style={s.title as TextStyle}>{step === "mobile" ? "Where do we reach you?" : "What is your email?"}</Text>
          <View style={s.field as ViewStyle}>
            <Text style={s.label}>{step === "mobile" ? "Mobile" : "Email"}</Text>
            <InkRest on={busy === "send"}>{step === "mobile"
              ? box("phone", <TextInput testID="signin-phone" autoFocus accessibilityLabel="Mobile" style={s.input as TextStyle} keyboardType="number-pad" autoComplete="tel" placeholder="10 digit number" placeholderTextColor={tokens.color.textMuted}
                  value={phone} onChangeText={(t) => { setPhone(cleanPhone(t)); setError(null); }} onFocus={() => setFocus("phone")} onBlur={() => setFocus(null)} onSubmitEditing={go} returnKeyType="go" />)
              : box("email", <TextInput testID="signin-email" autoFocus editable={busy !== "email"} accessibilityLabel="Email" style={s.input as TextStyle} keyboardType="email-address" autoComplete="username" autoCapitalize="none" placeholder="name@example.com" placeholderTextColor={tokens.color.textMuted}
                  value={email} onChangeText={(t) => { setEmail(t); setError(null); }} onFocus={() => setFocus("email")} onBlur={() => { setFocus(null); if (email1) setLeft(true); }} onSubmitEditing={go} returnKeyType="next" />)}</InkRest>
          </View>
          {line(ok ? "" : step === "mobile" ? "Enter your 10 digit number." : emailLine(email1, left))}
          <View style={s.foot as ViewStyle}>
            {others}
            {step === "mobile"
              ? <InkButton label="Send code" busy={busy === "send"} busyLabel="Sending code" onPress={go} disabled={!ok || !!busy || error?.error === "too_many_sends"} testID="signin-send" />   /* CR-0011 */
              : <InkButton label="Continue" busy={busy === "email"} busyLabel="Checking email" onPress={go} disabled={!ok || !!busy} testID="signin-email-continue" />   /* CR-0019 */}
          </View>
        </View>
      </InkWelcomeFrame>
    );
  }

  if (step === "password") {
    const ok = password.length >= (has === "new" ? MIN_PW : 1);
    const held = busy === "password";   // CR-0022: the password is checked: the field is read-only, Show and Change email rest
    return (
      <InkWelcomeFrame testID="signin-password">
        <View style={s.body as ViewStyle}>
          <Text accessibilityRole="header" style={s.title as TextStyle}>{has === "new" ? "Set a password" : "Enter your password"}</Text>
          <Text style={s.sub as TextStyle}>For {email1}</Text>
          <View style={s.field as ViewStyle}>
            <Text style={s.label}>Password</Text>
            {box("password",
              <TextInput testID="signin-password-input" autoFocus editable={busy !== "password"} accessibilityLabel="Password" style={[s.input as TextStyle, { paddingRight: 64 }]} secureTextEntry={!shown} autoCapitalize="none" autoComplete={has === "new" ? "new-password" : "current-password"}
                value={password} onChangeText={(t) => { setPassword(t); setError(null); }} onFocus={() => setFocus("password")} onBlur={() => setFocus(null)} onSubmitEditing={() => { if (ok) void enter(); }} returnKeyType="go" />,
              <Pressable style={[s.show as ViewStyle, held && restStyle]} disabled={held} hitSlop={showHit} onPress={() => setShown((v) => !v)} accessibilityRole="button" testID="signin-show"><Text style={s.linkText}>{shown ? "Hide" : "Show"}</Text></Pressable>)}
          </View>
          <View style={s.codeRow as ViewStyle}>
            <Pressable style={[s.link as ViewStyle, held && restStyle]} disabled={held} hitSlop={linkHit} onPress={back} accessibilityRole="button" testID="signin-change-email"><Text style={s.linkText}>Change email</Text></Pressable>
            {has === "new" ? <Text style={s.wait}>8 characters or more</Text> : null}
          </View>
          {line("")}
          <View style={s.foot as ViewStyle}>
            {others}
            <InkButton label="Continue" busy={held} busyLabel="Signing in" onPress={() => void enter()} disabled={!ok || !!busy} testID="signin-password-continue" />   {/* CR-0022 */}
          </View>
        </View>
      </InkWelcomeFrame>
    );
  }

  return (
    <InkWelcomeFrame testID="signin-code">
      <View style={s.body as ViewStyle}>
        <Text accessibilityRole="header" style={s.title as TextStyle}>Enter the 6 digit code</Text>
        <Text style={s.sub as TextStyle}>Sent to {showPhone(phone)}</Text>
        <InkRest on={busy === "verify"}><View style={s.boxes as ViewStyle}>
          {digits.map((d, i) => (
            <TextInput key={i} ref={(el) => { boxes.current[i] = el; }} accessibilityLabel={`Digit ${i + 1}`} testID={`signin-digit-${i + 1}`} value={d} editable={!busy}
              style={[s.digit as TextStyle, focus === `d${i}` && { borderWidth: 2, borderColor: tokens.color.mdPrimary }]} keyboardType="number-pad" autoComplete={i === 0 ? "sms-otp" : "off"} textContentType={i === 0 ? "oneTimeCode" : "none"}
              onFocus={() => setFocus(`d${i}`)} onBlur={() => setFocus(null)}
              onChangeText={(v) => typeAt(i, d && v.length === 2 ? (v.startsWith(d) ? v.slice(1) : v.slice(0, 1)) : v)}   /* a digit typed in a full box replaces it */
              onKeyPress={(e) => { if (e.nativeEvent.key === "Backspace" && !d && i > 0) boxes.current[i - 1]?.focus(); }} />
          ))}
        </View></InkRest>
        <InkRest on={busy === "verify"}><View style={[s.codeRow as ViewStyle, { marginTop: -4 }]}>
          <Pressable style={s.link as ViewStyle} hitSlop={linkHit} onPress={back} accessibilityRole="button" testID="signin-change-number"><Text style={s.linkText}>Change number</Text></Pressable>
          {wait > 0
            ? <Text accessibilityRole="timer" style={s.wait}>Resend code in {wait} sec</Text>
            : <Pressable style={s.link as ViewStyle} hitSlop={linkHit} onPress={() => void send()} disabled={!!busy || error?.error === "too_many_sends"} accessibilityRole="button" testID="signin-resend"><Text style={[s.linkText, (busy || error?.error === "too_many_sends") && { color: tokens.color.textMuted }]}>Resend code</Text></Pressable>}
        </View></InkRest>
        {line("")}
        <View style={s.foot as ViewStyle}>
          {/* CR-0016: Verify keeps its word with the bar while the code is checked; a new code being sent (Resend) is not a check: off, no bar */}
          <InkButton label="Verify" busy={busy === "verify"} busyLabel="Checking code" onPress={() => void verify()} disabled={code.length !== 6 || !!busy} testID="signin-verify" />
        </View>
      </View>
    </InkWelcomeFrame>
  );
};
