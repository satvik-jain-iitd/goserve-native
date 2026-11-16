export interface CustomizerOption {
  id: string;
  name: string;
  priceDelta: number;
  isAvailable?: boolean;
}

export interface CustomizerGroup {
  id: string;
  title: string;
  type: "single" | "multiple";
  required?: boolean;
  maxSelection?: number;
  options: CustomizerOption[];
}

export type StockStatus = "in_stock" | "low_stock" | "sold_out";

export interface MenuItem {
  id: string;
  name: string;
  hindiName?: string;
  category: string;
  price: number;
  strikethroughPrice?: number;
  description: string;
  portionDetails: string;
  isVeg: boolean;
  imageUrl: string;
  rating: number;
  ratingCount: number;
  isCustomizable?: boolean;
  customizerGroups?: CustomizerGroup[];
  stockStatus: StockStatus;
  stockRemaining?: number;
  tags?: string[];
  prepTimeMinutes: number;
  calories?: number;
}

export const MENU_CATEGORIES = [
  "All",
  "Daily Thalis",
  "Breads & Rotis",
  "Home-Style Sabzis",
  "Mini Meals",
  "Dals & Rice",
  "Sides & Chutneys",
  "Drinks & Snacks"
] as const;

export type MenuCategory = (typeof MENU_CATEGORIES)[number];

