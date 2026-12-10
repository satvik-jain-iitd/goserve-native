// Port of GoServe web origin/main:app/src/screens/OtpSheet.tsx (+ lib/otp.ts words) at commit ac13c7ab16b43ae69542c8d3cab35767f6763acb.
// The phone code sheet: number, code with a resend timer, the contract's error lines, and the returning customer
// (a number that is already used: "Sign in with this number" or "Use another number").
// Owner rules that win over web: the main button is last and rides on top of the keyboard; a tapped field's own border turns the brand colour.
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { TornTop } from "@goserve/ui-components";

export type OtpResult = { ok: true } | { ok: false; error: string; message: string };
export type OtpFail = OtpResult & { ok: false };
// web lib/otp.ts: link = the number joins this guest; signin = the returning customer takes the old account back.
export interface OtpApi {
  sendCode: (phone: string) => Promise<OtpResult>;
  verifyCode: (phone: string, code: string) => Promise<OtpResult>;
  sendSignInCode: (phone: string) => Promise<OtpResult>;
  finishSignIn: (phone: string, code: string) => Promise<OtpResult>;
}
const soon = (): Promise<OtpResult> => new Promise((r) => setTimeout(() => r({ ok: true }), 400));
// ponytail: no SMS and no auth in native yet. Every send and every 6 digit code passes, so phone_in_use, wrong_code and
// too_many_sends are only reachable through the `api` and `start` props. Upgrade: the web /otp/send, /otp/verify, /otp/claim calls.
export const mockOtp: OtpApi = { sendCode: soon, verifyCode: soon, sendSignInCode: soon, finishSignIn: soon };

export const isMobile = (d: string) => /^[6-9]\d{9}$/.test(d);
export const showPhone = (d: string) => `+91 ${d}`;   // ten digits together, never split

export interface OtpSheetProps {
  visible: boolean;
  phone?: string;
  onClose: () => void;
  onVerified: (phone: string, name?: string) => void;
  welcome?: boolean;
  api?: OtpApi;
  /** The state the sheet opens in. The app never sets it; tests and previews do. */
  start?: { step?: "number" | "code"; mode?: "link" | "signin"; error?: OtpFail | null; digits?: string; wait?: number };
}

const RESEND_S = 30;
const EMPTY = ["", "", "", "", "", ""];
const boxesOf = (code = "") => EMPTY.map((_, i) => code[i] ?? "");

export const OtpSheet: React.FC<OtpSheetProps> = ({
  visible,
  phone: initialPhone = "",
  onClose,
  onVerified,
  welcome = false,
  api = mockOtp,
  start,
}) => {
  const clean = initialPhone.replace(/\D/g, "").slice(-10);
  const [phone, setPhone] = useState(isMobile(clean) ? clean : "");
  const [step, setStep] = useState<"number" | "code">(start?.step ?? "number");
  const [mode, setMode] = useState<"link" | "signin">(start?.mode ?? "link");   // signin = the returning customer
  const [digits, setDigits] = useState<string[]>(boxesOf(start?.digits));
  const [error, setError] = useState<OtpFail | null>(start?.error ?? null);
  const [busy, setBusy] = useState(false);
  const [timer, setTimer] = useState(start?.wait ?? RESEND_S);
  const [focused, setFocused] = useState<"phone" | number | null>(null);

  const digitInputRefs = useRef<any[]>([]);

  const slideAnim = useRef(new Animated.Value(300)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setStep(start?.step ?? "number");
      setMode(start?.mode ?? "link");
      setDigits(boxesOf(start?.digits));
      setError(start?.error ?? null);
      setBusy(false);
      setTimer(start?.wait ?? RESEND_S);
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }).start();
    } else {
      slideAnim.setValue(300);
    }
  }, [visible]);

  // Resend countdown
  useEffect(() => {
    if (step !== "code" || timer <= 0) return;
    const t = setInterval(() => setTimer((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [step, timer]);

  const shake = () => {
    Animated.sequence([-8, 8, -6, 6, 0].map((toValue) => Animated.timing(shakeAnim, { toValue, duration: 60, useNativeDriver: true }))).start();
  };

  const locked = error?.error === "too_many_sends";
  const code = digits.join("");
  const fail = (r: OtpResult) => { setError(r.ok ? null : r); if (!r.ok) shake(); return r.ok; };

  const send = async (m = mode) => {
    setBusy(true);
    setError(null);
    const ok = fail(m === "signin" ? await api.sendSignInCode(phone) : await api.sendCode(phone));
    setBusy(false);
    if (!ok) return;
    setDigits(EMPTY);
    setStep("code");
    setTimer(RESEND_S);
    setTimeout(() => digitInputRefs.current[0]?.focus(), 100);
  };
  const verify = async () => {
    setBusy(true);
    setError(null);
    const r = mode === "signin" ? await api.finishSignIn(phone, code) : await api.verifyCode(phone, code);
    setBusy(false);
    if (fail(r)) onVerified(showPhone(phone));
  };
  // ponytail: web also carries the guest's token so the guest's orders move to the old account (/otp/claim). No sessions in native yet.
  const signInInstead = () => { setMode("signin"); void send("signin"); };
  const anotherNumber = () => { setStep("number"); setMode("link"); setError(null); setPhone(""); };

  const typeAt = (i: number, value: string) => {
    const only = value.replace(/\D/g, "");
    if (!only) return setDigits((d) => d.map((x, j) => (j === i ? "" : x)));
    setDigits((d) => {
      const next = [...d];
      only.slice(0, 6 - i).split("").forEach((c, k) => { next[i + k] = c; });   // a paste or the phone's autofill fills the boxes after this one too
      return next;
    });
    digitInputRefs.current[Math.min(i + only.length, 5)]?.focus();
  };

  const mainButton = (label: string, off: boolean, onPress: () => void) => (
    <TouchableOpacity
      style={[styles.primaryButton, off && styles.disabledButton]}
      onPress={onPress}
      disabled={off}
      activeOpacity={0.88}
      accessibilityRole="button"
    >
      {busy ? <ActivityIndicator size="small" color={Palette.white} /> : <Text style={styles.primaryButtonText}>{label}</Text>}
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={welcome ? undefined : onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={welcome ? undefined : onClose} />

        <Animated.View style={[styles.sheetContainer, { transform: [{ translateY: slideAnim }, { translateX: shakeAnim }] }]}>
          <TornTop style={styles.tornTop} fillColor="#FDFCFA" strokeColor="#D2D6CC" />

          <View style={styles.sheetContent}>
            <View style={styles.headerRow}>
              <Text style={styles.sheetTitle} accessibilityRole="header">
                {step === "number" ? (welcome ? "Where do we reach you?" : "Your mobile number") : "Enter the 6 digit code"}
              </Text>
              {!welcome && (
                <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <GoIcon.Close size={18} color={Palette.ink} />
                </TouchableOpacity>
              )}
            </View>

            {step === "number" ? (
              <>
                <Text style={styles.fieldLabel}>{welcome ? "Mobile" : "Mobile number"}</Text>
                <View style={styles.phoneInputRow}>
                  <View style={styles.countryCodeBadge}>
                    <Text style={styles.countryCodeText}>+91</Text>
                  </View>
                  <TextInput
                    style={[styles.phoneInput, focused === "phone" && styles.fieldFocused]}
                    placeholder={welcome ? "10 digit number" : undefined}
                    placeholderTextColor={Palette.textMuted}
                    keyboardType="number-pad"
                    autoComplete="tel"
                    maxLength={10}
                    value={phone}
                    accessibilityLabel={welcome ? "Mobile" : "Mobile number"}
                    onFocus={() => setFocused("phone")}
                    onBlur={() => setFocused(null)}
                    onChangeText={(val) => { setPhone(val.replace(/\D/g, "")); setError(null); }}
                  />
                </View>

                {error && <Text accessibilityRole="alert" style={styles.errorText}>{error.message}</Text>}
                {!isMobile(phone) && !busy && !locked && <Text style={styles.reasonText}>Enter your 10 digit number.</Text>}

                {!welcome && (
                  <TouchableOpacity style={styles.ghostButton} onPress={onClose} accessibilityRole="button">
                    <Text style={styles.ghostButtonText}>Not now</Text>
                  </TouchableOpacity>
                )}
                {mainButton("Send code", !isMobile(phone) || busy || locked, () => void send())}
              </>
            ) : (
              <>
                <View style={styles.sentInfoRow}>
                  <Text style={styles.sentInfoText}>Sent to {showPhone(phone)}</Text>
                  <TouchableOpacity onPress={anotherNumber} accessibilityRole="button">
                    <Text style={styles.changeLinkText}>Change number</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.otpGrid}>
                  {digits.map((digit, idx) => (
                    <View key={idx} style={[styles.otpBox, digit ? styles.otpBoxFilled : null, focused === idx && styles.fieldFocused]}>
                      <TextInput
                        ref={(el) => { digitInputRefs.current[idx] = el; }}
                        style={styles.otpDigitInput}
                        keyboardType="number-pad"
                        autoComplete={idx === 0 ? (Platform.OS === "android" ? "sms-otp" : "one-time-code") : "off"}
                        textContentType={idx === 0 ? "oneTimeCode" : "none"}
                        accessibilityLabel={`Digit ${idx + 1}`}
                        value={digit}
                        editable={!busy}
                        onFocus={() => setFocused(idx)}
                        onBlur={() => setFocused(null)}
                        onChangeText={(v) => typeAt(idx, v)}
                        onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === "Backspace" && !digit && idx > 0) digitInputRefs.current[idx - 1]?.focus(); }}
                      />
                    </View>
                  ))}
                </View>

                {error && <Text accessibilityRole="alert" style={styles.errorText}>{error.message}</Text>}
                {error?.error === "phone_in_use" && (
                  <View style={styles.choices}>
                    <TouchableOpacity style={styles.outlineButton} onPress={anotherNumber} accessibilityRole="button">
                      <Text style={styles.outlineButtonText}>Use another number</Text>
                    </TouchableOpacity>
                    {mainButton("Sign in with this number", busy, signInInstead)}
                  </View>
                )}
                {code.length !== 6 && !busy && <Text style={styles.reasonText}>Enter the 6 digit code.</Text>}

                <View style={styles.resendRow}>
                  {timer > 0 ? (
                    <Text style={styles.resendTimerText}>Resend code in {timer} sec</Text>
                  ) : (
                    <TouchableOpacity onPress={() => void send()} disabled={busy || locked} accessibilityRole="button" style={(busy || locked) && styles.disabledButton}>
                      <Text style={styles.resendActiveText}>Resend code</Text>
                    </TouchableOpacity>
                  )}
                </View>
                {mainButton("Verify", code.length !== 6 || busy, () => void verify())}
              </>
            )}
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(38, 53, 40, 0.45)",
    justifyContent: "flex-end",
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: "#FDFCFA",
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: "#D2D6CC",
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 12,
  },
  tornTop: {
    position: "absolute",
    top: -9.5,
    left: -1.5,
    right: -1.5,
    height: 10,
    zIndex: 10,
    ...(Platform.OS === "web" ? ({ width: "calc(100% + 3px)" } as any) : { width: undefined }),
  },
  sheetContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl + 8,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  sheetTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 20,
    fontWeight: "700",
    color: Palette.ink,
    letterSpacing: -0.3,
  },
  phoneInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: Spacing.md,
  },
  countryCodeBadge: {
    backgroundColor: "#F2F4ED",
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
  },
  countryCodeText: {
    fontFamily: FontFamilies.mono,
    fontSize: 14,
    fontWeight: "700",
    color: Palette.ink,
  },
  phoneInput: {
    flex: 1,
    height: 52,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    fontFamily: FontFamilies.mono,
    fontSize: 16,
    fontWeight: "600",
    color: Palette.ink,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },
  primaryButton: {
    backgroundColor: Palette.forestGreen,
    height: 52,
    borderRadius: Radius.sm,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 6,
    shadowColor: Palette.forestGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryButtonText: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  disabledButton: {
    opacity: 0.5,
  },
  ghostButton: {
    alignItems: "center",
    paddingVertical: Spacing.md,
    marginTop: 4,
  },
  ghostButtonText: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    color: Palette.textMuted,
  },
  sentInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sentInfoText: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.textMuted,
  },
  changeLinkText: {
    fontFamily: FontFamilies.body,
    fontSize: 12,
    fontWeight: "600",
    color: Palette.forestGreen,
    textDecorationLine: "underline",
  },
  otpGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: Spacing.md,
  },
  otpBox: {
    flex: 1,
    height: 54,
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    borderRadius: Radius.sm,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  otpBoxFilled: {
    borderColor: Palette.forestGreen,
    backgroundColor: "#F4F7EE",
  },
  otpDigitInput: {
    fontFamily: FontFamilies.mono,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.ink,
    textAlign: "center",
    width: "100%",
    height: "100%",
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
  },
  resendRow: {
    alignItems: "center",
    marginVertical: Spacing.sm,
  },
  resendTimerText: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    color: Palette.textMuted,
  },
  resendActiveText: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    fontWeight: "700",
    color: Palette.forestGreen,
    textDecorationLine: "underline",
  },
  fieldLabel: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: Palette.textMuted,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  // A tapped field: its own border turns the brand colour. No ring, no size change.
  fieldFocused: {
    borderColor: Palette.forestGreen,
  },
  choices: {
    marginBottom: Spacing.sm,
  },
  outlineButton: {
    height: 52,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: Palette.forestGreen,
    justifyContent: "center",
    alignItems: "center",
  },
  outlineButtonText: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  errorText: {
    fontFamily: FontFamilies.body,
    fontSize: 12,
    color: Palette.error,
    marginBottom: 8,
  },
  reasonText: {
    fontFamily: FontFamilies.body,
    fontSize: 12,
    color: Palette.textMuted,
    marginBottom: 8,
  },
});
