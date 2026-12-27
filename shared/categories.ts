import { themes } from "./tokens";

export const COLOR_COUNT = themes.light.colors.shades.bar.length;
export const MAX_NAME = 40;

/** Our icon set. Each app maps these names to its own icon library, in
 * category-icon.tsx. */
export const ICONS = [
  "food",
  "coffee",
  "drinks",
  "groceries",
  "bus",
  "car",
  "fuel",
  "travel",
  "home",
  "bill",
  "power",
  "water",
  "wifi",
  "phone",
  "shopping",
  "clothes",
  "computer",
  "health",
  "fitness",
  "beauty",
  "games",
  "movies",
  "music",
  "book",
  "school",
  "gift",
  "heart",
  "baby",
  "pet",
  "family",
  "church",
  "tools",
  "work",
  "cash",
  "savings",
  "bank",
  "chart",
  "refund",
  "other",
] as const;

export type IconName = (typeof ICONS)[number];

export const KINDS = [
  { label: "Spending", value: "spending" },
  { label: "Income", value: "income" },
] as const;

interface Starter {
  color: number;
  icon: IconName;
  kind: "income" | "spending";
  name: string;
  subs?: string[];
}

/** What a new person starts with. Colors next to each other differ. */
export const STARTERS: Starter[] = [
  {
    color: 1,
    icon: "food",
    kind: "spending",
    name: "Food",
    subs: ["Breakfast", "Lunch", "Dinner", "Snacks", "Coffee", "Delivery"],
  },
  { color: 3, icon: "groceries", kind: "spending", name: "Groceries" },
  {
    color: 5,
    icon: "bus",
    kind: "spending",
    name: "Transport",
    subs: ["Commute", "Ride app", "Gas", "Parking", "Toll"],
  },
  {
    color: 2,
    icon: "bill",
    kind: "spending",
    name: "Bills",
    subs: ["Electricity", "Water", "Internet", "Phone"],
  },
  {
    color: 10,
    icon: "home",
    kind: "spending",
    name: "Home",
    subs: ["Rent", "Repairs", "Supplies"],
  },
  {
    color: 0,
    icon: "shopping",
    kind: "spending",
    name: "Shopping",
    subs: ["Clothes", "Gadgets"],
  },
  {
    color: 9,
    icon: "health",
    kind: "spending",
    name: "Health",
    subs: ["Medicine", "Doctor"],
  },
  { color: 7, icon: "beauty", kind: "spending", name: "Self-care" },
  {
    color: 6,
    icon: "games",
    kind: "spending",
    name: "Fun",
    subs: ["Movies", "Games", "Subscriptions"],
  },
  { color: 4, icon: "family", kind: "spending", name: "Family" },
  { color: 8, icon: "gift", kind: "spending", name: "Gifts" },
  { color: 11, icon: "other", kind: "spending", name: "Other" },
  { color: 3, icon: "work", kind: "income", name: "Salary" },
  { color: 5, icon: "computer", kind: "income", name: "Side job" },
  { color: 2, icon: "savings", kind: "income", name: "Interest" },
  { color: 0, icon: "gift", kind: "income", name: "Gifts" },
  { color: 9, icon: "refund", kind: "income", name: "Refunds" },
  { color: 11, icon: "other", kind: "income", name: "Other" },
];

interface Category {
  _id: string;
  archived: boolean;
  kind: "income" | "spending";
  parentId?: string;
}

/** The categories entry shows. */
export const topLevel = <T extends Category>(all: T[], kind: T["kind"]) =>
  all.filter((c) => c.kind === kind && !(c.parentId || c.archived));

/** A category's sub-categories that entry shows. */
export const subsOf = <T extends Category>(all: T[], id: string | undefined) =>
  all.filter((c) => id && c.parentId === id && !c.archived);

/** The color a kind uses least, for a new category. */
export function nextColor(
  all: (Category & { color: number })[],
  kind: Category["kind"]
) {
  const used = topLevel(all, kind);
  const counts = Array.from(
    { length: COLOR_COUNT },
    (_, i) => used.filter(({ color }) => color === i).length
  );
  return counts.indexOf(Math.min(...counts));
}
