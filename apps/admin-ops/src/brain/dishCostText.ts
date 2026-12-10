// Epic 6 (6-S21): the dish cost as text in the editor. Same rupee rule as toPaise in ../screens/AdminMenu.tsx:26, and 0 is refused.
export const COST_TEXT_ERROR = "Type the cost in rupees, for example 38 or 38.50.";

/** 3800 -> "38", 3850 -> "38.50". */
export const costTextOf = (paise: number): string => (paise / 100).toFixed(paise % 100 ? 2 : 0);

export function costPaiseOf(text: string): { paise: number } | { error: string } {
  const s = text.trim();
  const paise = /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : 0;
  return paise > 0 ? { paise } : { error: COST_TEXT_ERROR };
}
