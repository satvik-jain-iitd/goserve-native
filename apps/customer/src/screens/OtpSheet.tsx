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

export interface OtpSheetProps {
  visible: boolean;
  phone?: string;
  onClose: () => void;
  onVerified: (phone: string, name?: string) => void;
  welcome?: boolean;
}

const RESEND_S = 30;

/**
 * Story S1.1b (XS): Slide-up OtpSheet modal component
 * Matching canonical origin/main:app/src/screens/OtpSheet.tsx:
 * - Slide-up bottom sheet modal (triggered by onOpenPhoneAuth)
 * - 10-digit mobile field with "+91" country box
 * - 6-digit OTP code inputs with auto-advance and 30s resend timer
 * - Dismiss / close gesture & "Not now" button
 */
export const OtpSheet: React.FC<OtpSheetProps> = ({
  visible,
  phone: initialPhone = "",
  onClose,
  onVerified,
  welcome = false,
}) => {
  const [phone, setPhone] = useState(initialPhone.replace(/\D/g, ""));
  const [step, setStep] = useState<"number" | "code">("number");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [timer, setTimer] = useState(RESEND_S);
  const [isResendActive, setIsResendActive] = useState(false);

  const phoneInputRef = useRef<any>(null);
  const digitInputRefs = useRef<any[]>([]);

  // Motion Animations
  const slideAnim = useRef(new Animated.Value(300)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const digitScales = useRef([
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
  ]).current;

  useEffect(() => {
    if (visible) {
      setStep("number");
      setDigits(["", "", "", "", "", ""]);
      setError(null);
      setBusy(false);
      setTimer(RESEND_S);
      setIsResendActive(false);
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(300);
    }
  }, [visible]);

  // Resend countdown timer
  useEffect(() => {
    let interval: any = null;
    if (step === "code" && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setIsResendActive(true);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const triggerErrorShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleSendCode = () => {
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setError("Enter your 10 digit number.");
      triggerErrorShake();
      return;
    }
    setError(null);
    setBusy(true);

    setTimeout(() => {
      setBusy(false);
      setStep("code");
      setTimer(RESEND_S);
      setIsResendActive(false);
      setTimeout(() => {
        digitInputRefs.current[0]?.focus();
      }, 100);
    }, 400);
  };

  const handleDigitChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      const copy = [...digits];
      copy[index] = "";
      setDigits(copy);
      return;
    }

    const copy = [...digits];
    if (clean.length > 1) {
      clean.slice(0, 6 - index).split("").forEach((c, k) => {
        copy[index + k] = c;
      });
      setDigits(copy);
      const nextFocus = Math.min(index + clean.length, 5);
      digitInputRefs.current[nextFocus]?.focus();
      return;
    }

    copy[index] = clean;
    setDigits(copy);

    Animated.sequence([
      Animated.timing(digitScales[index], { toValue: 1.25, duration: 60, useNativeDriver: true }),
      Animated.spring(digitScales[index], { toValue: 1.0, tension: 100, friction: 6, useNativeDriver: true }),
    ]).start();

    if (index < 5) {
      digitInputRefs.current[index + 1]?.focus();
    }
  };

  const handleBackspace = (index: number, key: string) => {
    if (key === "Backspace" && !digits[index] && index > 0) {
      digitInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = () => {
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Enter the 6 digit code.");
      triggerErrorShake();
      return;
    }

    setBusy(true);
    setError(null);

    setTimeout(() => {
      setBusy(false);
      onVerified(`+91 ${phone}`, "Customer");
      onClose();
    }, 400);
  };

  const handleQuickTestFill = () => {
    setDigits(["1", "2", "3", "4", "5", "6"]);
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={welcome ? undefined : onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={welcome ? undefined : onClose}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              transform: [{ translateY: slideAnim }, { translateX: shakeAnim }],
            },
          ]}
        >
          {/* Perforated torn-top bill edge */}
          <TornTop style={styles.tornTop} fillColor="#FDFCFA" strokeColor="#D2D6CC" />

          <View style={styles.sheetContent}>
            {/* Header */}
            <View style={styles.headerRow}>
              <Text style={styles.sheetTitle}>
                {step === "number"
                  ? welcome
                    ? "Where do we reach you?"
                    : "Your mobile number"
                  : "Enter the 6 digit code"}
              </Text>
              {!welcome && (
                <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <GoIcon.Close size={18} color={Palette.ink} />
                </TouchableOpacity>
              )}
            </View>

            {step === "number" ? (
              <>
                <Text style={styles.sheetSubtitle}>
                  {welcome
                    ? "Enter your mobile number to sign in or get started."
                    : "We will send an SMS with a 6-digit verification code."}
                </Text>

                {/* Mobile input field (+91) */}
                <View style={styles.phoneInputRow}>
                  <View style={styles.countryCodeBadge}>
                    <Text style={styles.countryCodeText}>+91</Text>
                  </View>
                  <TextInput
                    ref={phoneInputRef}
                    style={styles.phoneInput}
                    placeholder="10 digit number"
                    placeholderTextColor="#7A857C"
                    keyboardType="number-pad"
                    maxLength={10}
                    value={phone}
                    onChangeText={(val) => {
                      setPhone(val.replace(/\D/g, ""));
                      if (error) setError(null);
                    }}
                  />
                </View>

                {error && <Text style={styles.errorText}>{error}</Text>}
                {phone.length > 0 && phone.length < 10 && !busy && (
                  <Text style={styles.reasonText}>Enter your 10 digit number.</Text>
                )}

                {/* Send code CTA */}
                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    (phone.length < 10 || busy) && styles.disabledButton,
                  ]}
                  onPress={handleSendCode}
                  disabled={phone.length < 10 || busy}
                  activeOpacity={0.88}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Send code →</Text>
                  )}
                </TouchableOpacity>

                {!welcome && (
                  <TouchableOpacity style={styles.ghostButton} onPress={onClose}>
                    <Text style={styles.ghostButtonText}>Not now</Text>
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <>
                {/* Step = Code */}
                <View style={styles.sentInfoRow}>
                  <Text style={styles.sentInfoText}>
                    Sent to +91 {phone.slice(0, 5)} {phone.slice(5)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setStep("number");
                      setError(null);
                    }}
                  >
                    <Text style={styles.changeLinkText}>Change number</Text>
                  </TouchableOpacity>
                </View>

                {/* 6 Digit Box Grid */}
                <View style={styles.otpGrid}>
                  {digits.map((digit, idx) => (
                    <Animated.View
                      key={idx}
                      style={[
                        styles.otpBox,
                        digit ? styles.otpBoxFilled : null,
                        { transform: [{ scale: digitScales[idx] }] },
                      ]}
                    >
                      <TextInput
                        ref={(el) => {
                          digitInputRefs.current[idx] = el;
                        }}
                        style={styles.otpDigitInput}
                        keyboardType="number-pad"
                        maxLength={1}
                        value={digit}
                        onChangeText={(v) => handleDigitChange(idx, v)}
                        onKeyPress={({ nativeEvent }) =>
                          handleBackspace(idx, nativeEvent.key)
                        }
                      />
                    </Animated.View>
                  ))}
                </View>

                {error && <Text style={styles.errorText}>{error}</Text>}

                {/* Quick test code */}
                <TouchableOpacity
                  style={styles.quickTestHelper}
                  onPress={handleQuickTestFill}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <GoIcon.Lightning size={12} color={Palette.forestGreen} style={{ marginRight: 4 }} />
                    <Text style={styles.quickTestText}>
                      Quick Test: Auto-fill <Text style={{ fontWeight: "700" }}>123456</Text>
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Verify CTA */}
                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    (digits.join("").length < 6 || busy) && styles.disabledButton,
                  ]}
                  onPress={handleVerify}
                  disabled={digits.join("").length < 6 || busy}
                  activeOpacity={0.88}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Verify & Continue →</Text>
                  )}
                </TouchableOpacity>

                {/* Resend Timer / Action */}
                <View style={styles.resendRow}>
                  {isResendActive ? (
                    <TouchableOpacity
                      onPress={() => {
                        setTimer(RESEND_S);
                        setIsResendActive(false);
                      }}
                    >
                      <Text style={styles.resendActiveText}>Resend code now</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.resendTimerText}>
                      Resend code in {timer}s
                    </Text>
                  )}
                </View>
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
  closeButton: {
    fontSize: 18,
    color: Palette.textMuted,
    paddingHorizontal: 6,
  },
  sheetSubtitle: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: Palette.textMuted,
    marginBottom: Spacing.base,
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
  },
  quickTestHelper: {
    alignSelf: "center",
    paddingVertical: 5,
    paddingHorizontal: 10,
    backgroundColor: "#EDF5DF",
    borderRadius: 6,
    marginBottom: 10,
  },
  quickTestText: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: "#3B6940",
  },
  resendRow: {
    alignItems: "center",
    marginTop: Spacing.md,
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
