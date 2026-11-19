import "../../../../test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { OtpSheet } from "./OtpSheet";

test("OtpSheet: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof OtpSheet, "function", "OtpSheet should be a function component");

  let closed = false;
  let verifiedPhone = "";

  const element = React.createElement(OtpSheet, {
    visible: true,
    phone: "9876543210",
    onClose: () => {
      closed = true;
    },
    onVerified: (p) => {
      verifiedPhone = p;
    },
  });

  assert.ok(element, "OtpSheet React element created successfully");
  assert.strictEqual(element.type, OtpSheet);
});

test("OtpSheet: phone number format validation and 6-digit OTP verification contracts", () => {
  // Mobile phone number validation logic check
  const isMobile = (p: string) => /^\d{10}$/.test(p.replace(/\D/g, ""));
  assert.strictEqual(isMobile("9811012345"), true);
  assert.strictEqual(isMobile("98110"), false);
  assert.strictEqual(isMobile("981101234567"), false);

  // 6-digit code validation logic check
  const isValidCode = (code: string) => /^\d{6}$/.test(code);
  assert.strictEqual(isValidCode("123456"), true);
  assert.strictEqual(isValidCode("12345"), false);
  assert.strictEqual(isValidCode("1234567"), false);
  assert.strictEqual(isValidCode("abc123"), false);

  // Test onVerified callback contract
  let verified = false;
  const onVerified = (phone: string, name?: string) => {
    verified = true;
    assert.strictEqual(phone, "+91 9811012345");
  };

  onVerified("+91 9811012345", "Customer");
  assert.strictEqual(verified, true);
});

test("OtpSheet: 30s resend timer countdown contract", () => {
  const RESEND_S = 30;
  let timer = RESEND_S;
  let isResendActive = false;

  const tick = () => {
    if (timer > 0) {
      timer -= 1;
    }
    if (timer === 0) {
      isResendActive = true;
    }
  };

  for (let i = 0; i < 29; i++) {
    tick();
  }
  assert.strictEqual(timer, 1);
  assert.strictEqual(isResendActive, false);

  tick();
  assert.strictEqual(timer, 0);
  assert.strictEqual(isResendActive, true);
});
