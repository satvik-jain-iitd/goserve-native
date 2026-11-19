/**
 * Formats paise into Indian Rupees matching canonical GoServe money.ts
 * Example: 16500 -> "₹165", 149950 -> "₹1499.50"
 */
export const formatRupees = (paise: number): string => {
  const rupees = paise / 100;
  return "₹" + (Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2));
};

/**
 * Formats ISO timestamp or Date into HH:MM (24-hour) string
 * Example: "2026-11-20T14:30:00Z" -> "14:30"
 */
export const hhmm = (iso: string | Date): string => {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
};

export const formatTime = hhmm;

/**
 * Formats an amount in Indian Rupees (INR)
 * Example: 165 -> "₹165", 1499.50 -> "₹1,499.50"
 */
export function formatCurrencyINR(amount: number, showDecimals = false): string {
  if (isNaN(amount)) return "₹0";
  if (showDecimals) {
    return `₹${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

/**
 * Formats ETA minutes into user-facing text
 * Example: 12 -> "12 mins", 1 -> "1 min", 0 -> "Arriving now"
 */
export function formatETA(minutes: number): string {
  if (minutes <= 0) return "Arriving now";
  if (minutes === 1) return "1 min";
  return `${minutes} mins`;
}

/**
 * Formats a short order display ID
 * Example: "GS-4829"
 */
export function formatDisplayId(id: string): string {
  if (id.startsWith("GS-")) return id;
  return `GS-${id.slice(-4).toUpperCase()}`;
}

/**
 * Formats a phone number for Indian display
 * Example: "9876543210" -> "+91 98765 43210"
 */
export function formatPhoneIN(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  const last10 = cleaned.slice(-10);
  if (last10.length === 10) {
    return `+91 ${last10.slice(0, 5)} ${last10.slice(5)}`;
  }
  return phone;
}
