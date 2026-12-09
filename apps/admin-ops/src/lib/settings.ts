// The admin's settings, with web's limits and words (origin/main ac13c7ab: lib/feeSetting, swapSetting, earlyFriend,
// incentive, pastDays, supportPhone, payMethods, otpSwitch, handoverSwitch).
// ponytail: kept in memory only. Web saves each one through its own database call; swap `store` for those calls when the server is wired.

import { rs } from "@goserve/shared-utils";

export const MAX_FEE_RUPEES = 200;
export const MAX_SWAP_PCT = 50;
export const EARLY_MIN = 10, EARLY_MAX = 500;
export const INC_MIN = 5, INC_MAX = 100, INC_STEP = 5;
export const MIN_DAYS = 0, MAX_DAYS = 30;

const whole = (text: string, min: number, max: number) => { const n = Number(text); return text.trim() !== "" && Number.isInteger(n) && n >= min && n <= max; };
export const feeProblem = (text: string): string | null => (whole(text, 0, MAX_FEE_RUPEES) ? null : `Type 0 to ${MAX_FEE_RUPEES} rupees.`);
export const swapPctProblem = (text: string): string | null => (whole(text, 0, MAX_SWAP_PCT) ? null : `Pick a whole number from 0 to ${MAX_SWAP_PCT}.`);
export const amountProblem = (text: string): string | null => (whole(text, EARLY_MIN, EARLY_MAX) ? null : `Pick a whole number of rupees from ${EARLY_MIN} to ${EARLY_MAX}.`);
export const supportPhoneProblem = (text: string): string | null => { const t = text.replace(/ /g, ""); return t === "" || /^[6-9]\d{9}$/.test(t) ? null : "Type a 10-digit mobile number."; };
export const showPhone = (p: string) => `${p.slice(0, 5)} ${p.slice(5)}`;

export type DoorMethod = "cash" | "upi_door";
export type Stamp = { by: string | null; at: string };
export type Settings = {
  fee: number; swapPct: number;                       // rupees; percent
  methods: DoorMethod[]; qr: boolean;
  earlyOn: boolean; earlyAmount: number;              // rupees
  incentiveOn: boolean; incentive: number; pastDays: number;
  otpLogin: boolean; emailLogin: boolean; handoverKitchen: boolean; handoverCustomer: boolean;
  supportPhone: string | null;
  stamps: Partial<Record<keyof Omit<Settings, "stamps">, Stamp>>;
};

// The server's own defaults (web supabase/migrations at 62d2cf4): both ways to pay at the door, 7 past days, every code switch off.
export const DEFAULTS: Settings = {
  fee: 0, swapPct: 10, methods: ["cash", "upi_door"], qr: false, earlyOn: false, earlyAmount: 100,
  incentiveOn: false, incentive: 10, pastDays: 7, otpLogin: false, emailLogin: false, handoverKitchen: false, handoverCustomer: false, supportPhone: null, stamps: {},
};

let store: Settings = { ...DEFAULTS, stamps: {} };
export const readSettings = (): Settings => store;
export function saveSettings(change: Partial<Omit<Settings, "stamps">>, at: string): Settings {
  const stamps = { ...store.stamps };
  for (const k of Object.keys(change) as (keyof Omit<Settings, "stamps">)[]) stamps[k] = { by: "you", at };
  store = { ...store, ...change, stamps };
  return store;
}
export const resetSettings = () => { store = { ...DEFAULTS, stamps: {} }; };

/** The database keeps one way to pay always on (web story #1263). */
export function setPayMethod(method: DoorMethod, on: boolean, at: string): { methods: DoorMethod[] } | { line: string } {
  const next = on ? Array.from(new Set([...store.methods, method])) : store.methods.filter((m) => m !== method);
  if (next.length === 0) return { line: "Keep one way to pay on." };
  saveSettings({ methods: next }, at);
  return { methods: next };
}

const METHOD: Record<DoorMethod, string> = { cash: "Cash", upi_door: "UPI at the door" };
/** The state line under each Settings row (web AdminSettings). */
export function settingsLines(s: Settings): Record<"pay" | "offers" | "fees" | "rider" | "login" | "handover" | "support", string> {
  const n = s.methods.map((m) => METHOD[m]);
  return {
    pay: `${n.join(" and ")} ${n.length > 1 ? "are" : "is"} on`,
    offers: s.earlyOn ? `Early friend offer is on, ${rs(s.earlyAmount)} off` : "Early friend offer is off",
    fees: `Delivery fee ${rs(s.fee)} · swap discount ${s.swapPct}%`,
    rider: `${s.pastDays} past days · incentive ${s.incentiveOn ? rs(s.incentive) : "off"}`,
    login: `Phone code ${s.otpLogin ? "on" : "off"} · email code ${s.emailLogin ? "on" : "off"}`,
    handover: `Kitchen ${s.handoverKitchen ? "on" : "off"} · customer ${s.handoverCustomer ? "on" : "off"}`,
    support: s.supportPhone ? "Support phone is set" : "Support phone is not set",
  };
}
