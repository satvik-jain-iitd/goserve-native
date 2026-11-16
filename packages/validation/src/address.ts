export const SERVICEABLE_PINCODES = ["110092", "110051", "110031"] as const;

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export function validatePhoneIN(phone: string): ValidationResult {
  const cleaned = phone.replace(/\D/g, "");
  const last10 = cleaned.slice(-10);
  if (last10.length !== 10) {
    return {
      isValid: false,
      error: "Please enter a valid 10-digit mobile number",
    };
  }
  // Indian mobile numbers start with 6, 7, 8, or 9
  if (!/^[6-9]\d{9}$/.test(last10)) {
    return {
      isValid: false,
      error: "Mobile number must start with 6, 7, 8, or 9",
    };
  }
  return { isValid: true };
}

export function validatePincode(pincode: string): ValidationResult {
  const cleaned = pincode.trim();
  if (!/^\d{6}$/.test(cleaned)) {
    return {
      isValid: false,
      error: "Pincode must be exactly 6 digits",
    };
  }
  return { isValid: true };
}

export function isPincodeServiceable(pincode: string): boolean {
  const cleaned = pincode.trim();
  return (SERVICEABLE_PINCODES as readonly string[]).includes(cleaned);
}
