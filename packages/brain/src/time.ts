// F1: time helpers (architecture.md 4.1). Pure: a time always comes in as an argument.

/** A moment, as an ISO string with its zone, as the server sends it: "2026-12-11T07:30:00.000Z". */
export type IsoTime = string;

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/** True for an ISO time with its zone that is a real moment. */
export const isIsoTime = (at: unknown): at is IsoTime => typeof at === "string" && ISO.test(at) && !Number.isNaN(Date.parse(at));

/** Whole minutes from one moment to a later one (rounded). */
export const minutesBetween = (from: IsoTime, to: IsoTime): number => Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
