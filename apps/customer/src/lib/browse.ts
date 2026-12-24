// Finding a dish on the loaded menu, as plain functions: search, ticked categories, veg only and sections. All local, no network.
// Port of web lib/browse.ts, lib/home.ts and MenuScreen.tsx 83-98 (b91fcdf), on the app's MenuItem.
// The "Open till" words are not here: openTextOf in api-client/liveOrder.ts has them.
import type { MenuItem } from "@goserve/domain-models";

export type Filter = { category?: string | null; categories?: string[]; vegOnly?: boolean; query?: string };
export type Section = { id: string; title: string; dishes: MenuItem[] };

export const isThali = (d: MenuItem): boolean => /thali/i.test(d.category ?? "");

// The dish's category in lower case; a dish with none is in the "menu" group. Every thali category is one group, "thali".
export const categoryKey = (d: MenuItem): string => (isThali(d) ? "thali" : d.category?.trim().toLowerCase() || "menu");

export const categoriesOf = (dishes: MenuItem[]): string[] => [...new Set(dishes.map((d) => d.category).filter(Boolean))];

export const filterDishes = (dishes: MenuItem[], f: Filter): MenuItem[] => {
  const q = (f.query ?? "").trim().toLowerCase();
  return dishes.filter((d) => (!f.category || d.category === f.category) && (!f.categories?.length || f.categories.includes(categoryKey(d))) && (!f.vegOnly || d.isVeg !== false) && (!q || d.name.toLowerCase().includes(q)));
};

export const thalisOf = (dishes: MenuItem[]): { veg?: MenuItem; nonveg?: MenuItem } => ({
  veg: dishes.find((d) => isThali(d) && d.isVeg !== false),
  nonveg: dishes.find((d) => isThali(d) && d.isVeg === false),
});

// The list's sections, in the menu's order. Thalis are not in them.
export const sectionsOf = (dishes: MenuItem[]): Section[] => {
  const out: Section[] = [];
  for (const d of dishes.filter((x) => !isThali(x))) {
    const title = d.category?.trim() ? d.category.trim().replace(/^./, (c) => c.toUpperCase()) : "Menu";
    const id = `sec-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const found = out.find((s) => s.id === id);
    if (found) found.dishes.push(d);
    else out.push({ id, title, dishes: [d] });
  }
  return out;
};

// The filter's rows: Thali first, so the counts add up to the total. No thali, no row.
export const filterSectionsOf = (dishes: MenuItem[]): Section[] => {
  const thalis = dishes.filter(isThali);
  return [...(thalis.length ? [{ id: "sec-thali", title: "Thali", dishes: thalis }] : []), ...sectionsOf(dishes)];
};

// What the menu shows. Today's thali stands on top only over the whole menu (`plain`) of an open kitchen.
// With a search or a ticked category every match is a row. A closed kitchen's thali comes after the other rows.
export const menuView = (all: MenuItem[], f: Filter, closed: boolean) => {
  const shown = filterDishes(all, f);
  const today = thalisOf(shown.filter((d) => d.stockStatus !== "sold_out"));   // a sold-out thali is not today's thali
  const plain = !(f.query ?? "").trim() && !f.categories?.length;
  const every = filterSectionsOf(shown);
  const hasToday = (s: Section) => s.dishes.some((d) => d.id === today.veg?.id || d.id === today.nonveg?.id);
  const rows = closed ? [...every.filter((s) => !hasToday(s)), ...every.filter(hasToday)] : plain ? sectionsOf(shown) : every;
  return { shown, thali: (plain && !closed ? today : {}) as typeof today, rows, plain };
};
