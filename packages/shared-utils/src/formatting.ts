/**
 * Owner, 9 Dec 2026 (docs/parity/06-decisions.md, DEC-22): an amount is written "Rs 165". The rupee sign is not used,
 * in any app. Every amount on every screen goes through `rs`, so the unit is changed in this one place.
 */
export const RUPEE = "Rs";

/** "Rs" and the amount, held together by a no-break space so a line never ends between the two. */
export const rs = (amount: number | string): string => `${RUPEE}\u00A0${amount}`;

/**
 * Formats paise as rupees. Same numbers as web's money.ts; the unit is "Rs" (DEC-22).
 * Example: 16500 -> "Rs 165", 149950 -> "Rs 1499.50"
 */
export const formatRupees = (paise: number): string => {
  const rupees = paise / 100;
  return rs(Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2));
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

/** Web's hhmm (lib/kitchen.ts): "19:00" today; "29 Nov 19:00" on another day. */
export const hhmmDay = (iso: string, now: number = Date.now()): string => {
  const d = new Date(iso);
  return d.toDateString() === new Date(now).toDateString() ? hhmm(iso) : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${hhmm(iso)}`;
};

/**
 * The number of an amount in rupees, grouped the Indian way, with no unit (a bill row prints it bare).
 * Example: 165 -> "165", 1499.50 with decimals -> "1,499.50"
 */
export function formatAmountINR(amount: number, showDecimals = false): string {
  if (isNaN(amount)) return "0";
  if (showDecimals) {
    return amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return Math.round(amount).toLocaleString("en-IN");
}

/**
 * Formats an amount in rupees with its unit.
 * Example: 165 -> "Rs 165", 1499.50 with decimals -> "Rs 1,499.50"
 */
export function formatCurrencyINR(amount: number, showDecimals = false): string {
  return rs(formatAmountINR(amount, showDecimals));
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
