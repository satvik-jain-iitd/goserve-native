// N-38 (web CR-0033b, daf7a671 App.tsx 470-476): the kitchens read behind the location step. A failed read says no internet;
// Try again keeps that line while it reads again, a new place starts clean, and an answer clears it.
import { liveOrder } from "@goserve/api-client";

export const NO_INTERNET = liveOrder.NO_INTERNET;
export const areaErrorWhile = (retry: boolean, was: string | null): string | null => (retry ? was : null);
export const readArea = async (read: () => Promise<unknown>): Promise<string | null> => {
  try { await read(); return null; } catch { return NO_INTERNET; }
};
