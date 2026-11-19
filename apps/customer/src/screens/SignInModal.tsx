import React, { useState } from "react";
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
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface SignInModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (phone: string, name: string) => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const [phone, setPhone] = useState("9876543210");
  const [name, setName] = useState("Satvik Jain");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSendOtp = () => {
    if (phone.length < 10) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep("otp");
      setOtp("1234"); // Simulated instant OTP for seamless testing
    }, 400);
  };

  const handleVerifyOtp = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onSuccess(phone, name);
      onClose();
    }, 400);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {step === "phone" ? "Welcome to GoServe" : "Verify Phone Number"}
              </Text>
              <Text style={styles.subtitle}>
                {step === "phone"
                  ? "Enter your 10-digit mobile number for order updates"
                  : `Enter 4-digit code sent to +91 ${phone}`}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <GoIcon.Close size={18} color={Palette.ink} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            {step === "phone" ? (
              <>
                <Text style={styles.inputLabel}>YOUR FULL NAME</Text>
                <TextInput
                  style={styles.textInput}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                  placeholderTextColor={Palette.textMuted}
                />

                <Text style={styles.inputLabel}>PHONE NUMBER</Text>
                <View style={styles.phoneInputRow}>
                  <View style={styles.countryCodeBadge}>
                    <Text style={styles.countryCode}>+91</Text>
                  </View>
                  <TextInput
                    style={styles.phoneInput}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    maxLength={10}
                    placeholder="98765 43210"
                    placeholderTextColor={Palette.textMuted}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, phone.length < 10 && styles.btnDisabled]}
                  disabled={phone.length < 10 || loading}
                  onPress={handleSendOtp}
                >
                  {loading ? (
                    <ActivityIndicator color={Palette.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Continue with OTP →</Text>
                  )}
                </TouchableOpacity>

                <Text style={styles.termsText}>
                  By continuing, you agree to GoServe's Terms of Service and Privacy Policy.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.inputLabel}>4-DIGIT OTP CODE</Text>
                <TextInput
                  style={styles.otpInput}
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="• • • •"
                  placeholderTextColor={Palette.textMuted}
                  autoFocus
                />

                <TouchableOpacity
                  style={[styles.primaryBtn, otp.length < 4 && styles.btnDisabled]}
                  disabled={otp.length < 4 || loading}
                  onPress={handleVerifyOtp}
                >
                  {loading ? (
                    <ActivityIndicator color={Palette.white} />
                  ) : (
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
                      <GoIcon.Check size={16} color={Palette.white} style={{ marginRight: 6 }} />
                      <Text style={styles.primaryBtnText}>Verify & Sign In</Text>
                    </View>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setStep("phone")}
                  style={styles.backLink}
                >
                  <Text style={styles.backLinkText}>← Change Mobile Number</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: Palette.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md + 4,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
  },
  title: {
    ...Typography.title,
    color: Palette.ink,
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Palette.parchment,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    fontSize: 16,
    color: Palette.ink,
    fontWeight: "700",
  },
  body: {
    padding: Spacing.md,
  },
  inputLabel: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 6,
    marginTop: 10,
  },
  textInput: {
    ...Typography.bodyMedium,
    backgroundColor: Palette.parchment,
    borderRadius: Radius.sm, // Square 6px
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    color: Palette.ink,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
  },
  phoneInputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  countryCodeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.parchment,
    borderRadius: Radius.sm, // Square 6px
    paddingHorizontal: 10,
    paddingVertical: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
  },
  flag: {
    fontSize: 14,
    marginRight: 4,
  },
  countryCode: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontWeight: "800",
    fontSize: 14,
  },
  phoneInput: {
    ...Typography.bodyMedium,
    flex: 1,
    backgroundColor: Palette.parchment,
    borderRadius: Radius.sm, // Square 6px
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    color: Palette.ink,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 1,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
  },
  otpInput: {
    ...Typography.title,
    backgroundColor: Palette.parchment,
    borderRadius: Radius.sm, // Square 6px
    paddingVertical: 14,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 8,
    color: Palette.ink,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.15)",
  },
  primaryBtn: {
    backgroundColor: Palette.deepGreen,
    borderRadius: Radius.sm, // Square 6px
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    shadowColor: Palette.deepGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: {
    ...Typography.bodyMedium,
    color: Palette.white,
    fontWeight: "800",
    fontSize: 14,
    letterSpacing: 0.5,
  },
  termsText: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 12,
    lineHeight: 16,
  },
  backLink: {
    alignItems: "center",
    marginTop: 16,
  },
  backLinkText: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontWeight: "800",
    fontSize: 12,
  },
});
