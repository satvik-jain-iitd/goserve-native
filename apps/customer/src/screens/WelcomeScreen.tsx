// The customer's first screen. Port of GoServe web origin/main:app/src/screens/OtpSheet.tsx (GoogleWelcome, the `googleOnly` switch)
// and lib/otpGate.ts at commit ac13c7ab16b43ae69542c8d3cab35767f6763acb.
// Web: the phone code login is OFF by default, so the welcome is one tap: Continue with Google, nothing else.
// Owner rules that win over web: with the switch on, the two ways stack full width with Google (the main one) last, no "Or" line.
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Animated,
  ActivityIndicator,
  Platform,
  Easing,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import Svg, { Path } from "react-native-svg";
import { ThaliVisualizer } from "../components/ThaliVisualizer";
import { TornTop } from "@goserve/ui-components";
import { OtpSheet } from "./OtpSheet";

export interface WelcomeScreenProps {
  onVerified: (phone: string, name?: string) => void;
  onOpenPhoneAuth?: () => void;
  /** Web's otp_login_on switch. Off (the default): only Google shows. */
  otpLoginOn?: boolean;
  /** A sign-in that failed: one line over the buttons. */
  error?: string | null;
}

// Flat full-width hairline divider replacing bumpy sawtooth
const FlatDivider: React.FC = () => {
  return <View style={styles.flatDivider} />;
};

// Official 4-Color Google G Icon Component in crisp white chip (using react-native-svg for 100% native cross-platform fidelity)
const GoogleIcon: React.FC = () => {
  return (
    <View style={styles.googleIconContainer}>
      <Svg width={20} height={20} viewBox="0 0 48 48">
        <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </Svg>
    </View>
  );
};

// Dialer Phone Handset Icon Component in GoServe brand colors
const PhoneDialerIcon: React.FC = () => {
  return (
    <View style={styles.phoneIconContainer}>
      <GoIcon.Phone size={18} color={Palette.forestGreen} />
    </View>
  );
};

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onVerified,
  onOpenPhoneAuth,
  otpLoginOn = false,   // ponytail: no settings row read in native yet, so the caller's value (default off, as on web) stands. Upgrade: web lib/otpSwitch watchOtpSwitch.
  error = null,
}) => {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [showOtpSheet, setShowOtpSheet] = useState(false);

  // Motion Choreography per user spec:
  // 1. Initial state: Thali appears, sets itself up, and vapors rise
  // 2. Once Thali completes and vapor rises (~2500ms):
  //    - GoServe brand header comes down from the top (translateY -32 -> 0, opacity 0 -> 1)
  //    - Sign in to start slip card comes up from the bottom (translateY 40 -> 0, opacity 0 -> 1)
  // 3. Tagline below Thali is removed per user request.
  const headerFadeAnim = useRef(new Animated.Value(0)).current;
  const headerDropAnim = useRef(new Animated.Value(-32)).current;
  const cardFadeAnim = useRef(new Animated.Value(0)).current;
  const cardRiseAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    // Reveal header (dropping from top) and sign-in slip card (rising from bottom)
    // after Thali is arranged and vapors rise (~2500ms)
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(headerFadeAnim, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(headerDropAnim, {
          toValue: 0,
          tension: 48,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(cardFadeAnim, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(cardRiseAnim, {
          toValue: 0,
          tension: 48,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  const handleGoogleSignIn = () => {
    setBusy(true);
    // ponytail: no Google sign-in in native yet; the tap always passes with a sample customer. Upgrade: web lib/auth linkGoogle.
    setTimeout(() => {
      setBusy(false);
      onVerified("+91 98110 12345", "Satvik");
    }, 450);
  };

  const handleTriggerPhoneAuth = () => {
    if (onOpenPhoneAuth) {
      onOpenPhoneAuth();
    } else {
      setShowOtpSheet(true);
    }
  };

  return (
    <View style={styles.screenContainer}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingTop: Math.max(insets.top, 20) + 12,
            paddingBottom: 270, // Ensures scroll clearance above bottom docked slip card
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Header — drops down from top after Thali completes */}
        <Animated.View
          style={[
            styles.header,
            {
              opacity: headerFadeAnim,
              transform: [{ translateY: headerDropAnim }],
            },
          ]}
        >
          <Image
            source={{
              uri: "https://raw.githubusercontent.com/satvik-jain-iitd/GoServe/dev/app/public/brand/lockup-day.png",
            }}
            style={styles.logoImage as any}
            resizeMode="contain"
          />
          <FlatDivider />
          <Text style={styles.kicker}>
            Hot meals from our kitchen for you in 20 mins
          </Text>
        </Animated.View>

        {/* Animated Thali Visualizer (Ink canvas motion) */}
        <View style={styles.visualizerSection}>
          <ThaliVisualizer size={210} />
        </View>
      </ScrollView>

      {/* Bottom Docked Paper Slip Card — comes up from bottom after Thali completes */}
      <Animated.View
        style={[
          styles.slipCard,
          {
            bottom: Math.max(insets.bottom, 12),
            opacity: cardFadeAnim,
            transform: [{ translateY: cardRiseAnim }],
          },
        ]}
      >
        {/* Signature Torn Top Perforated Sawtooth (origin/main:app/src/ui/index.tsx) */}
        <TornTop style={styles.tornTop} fillColor="#FDFCFA" strokeColor="#D2D6CC" />

        <View style={styles.slipBody}>
          {/* Slip Title & Subtitle */}
          <Text style={styles.slipTitle}>Sign in to start</Text>
          <Text style={styles.slipSubtitle}>
            Then: order alerts and your address.
          </Text>

          {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}

          {/* Terms and Privacy Notice */}
          <Text style={styles.termsText}>
            By continuing you agree to our{" "}
            <Text style={styles.termsLink}>Terms</Text> and{" "}
            <Text style={styles.termsLink}>Privacy</Text>
          </Text>

          {/* Option 1: Mobile Phone Auth (Square 6px with Phone Dialer Icon, NO 'Or') */}
          {otpLoginOn && (
          <TouchableOpacity
            style={styles.phoneButton}
            onPress={handleTriggerPhoneAuth}
            activeOpacity={0.8}
            testID="phone-signin-button"
            accessibilityRole="button"
            accessibilityLabel="Sign in with mobile number"
          >
            <PhoneDialerIcon />
            <Text style={styles.phoneButtonText}>Sign in with mobile number</Text>
          </TouchableOpacity>
          )}

          {/* Option 2 (Primary Thumb Zone): Google Blue Button with 4-color G chip */}
          <TouchableOpacity
            style={[styles.googleButton, busy && styles.disabledButton]}
            onPress={handleGoogleSignIn}
            disabled={busy}
            activeOpacity={0.88}
            testID="google-signin-button"
            accessibilityRole="button"
            accessibilityLabel="Continue with Google"
          >
            <GoogleIcon />
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            )}
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Slide-Up Mobile OTP Sheet Modal */}
      <OtpSheet
        visible={showOtpSheet}
        onClose={() => setShowOtpSheet(false)}
        onVerified={(verifiedPhone, verifiedName) => {
          setShowOtpSheet(false);
          onVerified(verifiedPhone, verifiedName);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  scrollContainer: {
    paddingHorizontal: Spacing.md,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    width: "100%",
    marginBottom: Spacing.sm,
  },
  logoImage: {
    width: 260,
    height: 42,
  },
  flatDivider: {
    width: "100%",
    maxWidth: 320,
    height: 1,
    backgroundColor: "rgba(38, 53, 40, 0.15)",
    marginVertical: 10,
  },
  kicker: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
    letterSpacing: 0.4,
    textAlign: "center",
  },
  visualizerSection: {
    marginTop: 20,
    marginBottom: Spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  slipCard: {
    position: "absolute",
    left: Spacing.md,
    right: Spacing.md,
    maxWidth: 400,
    alignSelf: "center",
    marginHorizontal: "auto",
    backgroundColor: "#FDFCFA",
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: "#D2D6CC",
    borderBottomLeftRadius: Radius.sm,
    borderBottomRightRadius: Radius.sm,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
  },
  tornTop: {
    position: "absolute",
    top: -9.5,
    left: -1.5,
    right: -1.5,
    height: 10,
    ...(Platform.OS === "web" ? ({ width: "calc(100% + 3px)" } as any) : { width: undefined }),
  },
  slipBody: {
    paddingHorizontal: Spacing.md + 4,
    paddingTop: Spacing.sm + 4,
    paddingBottom: Spacing.md + 2,
  },
  slipTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 20,
    fontWeight: "700",
    color: Palette.ink,
    letterSpacing: -0.4,
    marginBottom: 2,
  },
  slipSubtitle: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: Palette.textMuted,
    marginBottom: Spacing.xs,
  },
  termsText: {
    fontFamily: FontFamilies.body,
    fontSize: 11,
    color: Palette.textMuted,
    marginBottom: Spacing.sm,
    lineHeight: 16,
  },
  termsLink: {
    fontWeight: "700",
    color: Palette.forestGreen,
    textDecorationLine: "underline",
  },
  errorText: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: Palette.error,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  phoneButton: {
    width: "100%",
    height: 50,
    backgroundColor: "#FFFFFF",
    borderRadius: Radius.sm, // Strict 6px square corners
    borderWidth: 1.5,
    borderColor: "#D2D6CC",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    position: "relative",
    ...(Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as any) : {}),
  },
  phoneButtonText: {
    fontFamily: FontFamilies.display,
    fontSize: 15,
    fontWeight: "700",
    color: Palette.ink,
    letterSpacing: 0.1,
  },
  phoneIconContainer: {
    width: 38,
    height: 38,
    borderRadius: Radius.xs,
    backgroundColor: "#F2F4ED",
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
    left: 6,
  },
  googleButton: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4285F4", // Official Google Blue
    height: 50,
    borderRadius: Radius.sm, // Strict 6px square corners
    position: "relative",
    shadowColor: "#4285F4",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as any) : {}),
  },
  disabledButton: {
    opacity: 0.6,
  },
  googleIconContainer: {
    width: 38,
    height: 38,
    borderRadius: Radius.xs,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
    left: 6,
  },
  googleGText: {
    fontSize: 16,
    fontWeight: "900",
    color: "#4285F4",
    fontFamily: Platform.OS === "ios" ? "Helvetica" : "sans-serif",
  },
  googleButtonText: {
    fontFamily: FontFamilies.display,
    fontSize: 15.5,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
});
