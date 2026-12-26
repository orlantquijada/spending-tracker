import type { Every } from "./dates";
import { nextRepeat } from "./dates";
import { formatDate, parsePeso, toTyped } from "./format";

// Recurring items: their form, and how they read. The same on both apps.

/** The most days, weeks, or months between two dates. */
export const MAX_EVERY = 365;

export const UNITS = [
  { label: "Day", value: "day" },
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
] as const;

/** Still repeating. A finished installment keeps its next date, but has nothing
 * left to bill. */
export const isActive = (item: {
  installment?: { unbilled: number };
  nextDate?: string;
}) => item.nextDate !== undefined && item.installment?.unbilled !== 0;

const ONCE = { day: "Daily", month: "Monthly", week: "Weekly" };

/** "Monthly", or "Every 2 weeks". */
export const everyText = ({ count, unit }: Every) =>
  count === 1 ? ONCE[unit] : `Every ${count} ${unit}s`;

/** "Monthly. Next Jan 5", or that it's over. */
export const itemText = (
  item: Parameters<typeof isActive>[0] & { every: Every },
  today: string
) =>
  isActive(item) && item.nextDate
    ? `${everyText(item.every)}. Next ${formatDate(item.nextDate, today)}`
    : everyText(item.every);

interface Installment {
  count: number;
  left: number;
  unbilled: number;
}

/** What an item's next payment comes to. Undefined when it varies. The last of
 * an installment takes the centavos that didn't divide evenly. */
export function dueAmount({
  amount,
  installment,
}: {
  amount?: number;
  installment?: Installment;
}) {
  if (!installment) {
    return amount;
  }
  const { left, unbilled } = installment;
  return left === 1 ? unbilled : amount && Math.min(amount, unbilled);
}

/** Each date an item has coming, up to and including `until`, and its amount. */
export function upcoming(
  item: {
    amount?: number;
    every: Every;
    installment?: Installment;
    nextDate?: string;
    startDate: string;
  },
  until: string
) {
  const { amount, every, startDate } = item;
  const dates: { amount: number; date: string }[] = [];
  let { installment, nextDate: date } = item;
  while (date && date <= until && installment?.unbilled !== 0) {
    const due = dueAmount({ amount, installment }) ?? 0;
    dates.push({ amount: due, date });
    installment = installment && {
      ...installment,
      left: Math.max(1, installment.left - 1),
      unbilled: installment.unbilled - due,
    };
    date = nextRepeat(startDate, every, date);
  }
  return dates;
}

/** Items still repeating, soonest first, and the rest, newest first. */
export function splitItems<T extends Parameters<typeof isActive>[0]>(
  items: T[]
) {
  const next = ({ nextDate = "" }: T) => nextDate;
  return {
    active: items
      .filter(isActive)
      .sort((a, b) => next(a).localeCompare(next(b))),
    ended: items.filter((item) => !isActive(item)).reverse(),
  };
}

/** Who logs an item, for the form's choice and the item's screen. */
export const LOGS = [
  { label: "Automatic", value: "auto" },
  { label: "Ask me first", value: "ask" },
] as const;

/** Says what happens on each date. */
export const autoText = (auto: boolean) =>
  auto
    ? "It's logged by itself on each date, even if you don't open the app."
    : "It waits in To do from 7 days before, until you pay or skip it.";

/** What the form holds while someone types. */
export interface RecurringDraft<A, C> {
  accountId?: A;
  amount: string;
  /** Posts by itself. If not, it asks first. */
  auto: boolean;
  categoryId?: C;
  count: string;
  /** Missing means today for a new item, and no change for a saved one. */
  date?: string;
  kind: "income" | "spending";
  name: string;
  subcategoryId?: C;
  unit: Every["unit"];
}

export const EMPTY_RECURRING = {
  amount: "",
  auto: true,
  count: "1",
  kind: "spending",
  name: "",
  unit: "month",
} as const;

/** An item as its form would show it. */
export const toRecurringDraft = <A, C>(
  item: {
    accountId: A;
    amount?: number;
    auto: boolean;
    categoryId: C;
    every: Every;
    name: string;
    subcategoryId?: C;
  },
  kind: "income" | "spending"
): RecurringDraft<A, C> => ({
  accountId: item.accountId,
  amount: item.amount === undefined ? "" : toTyped(item.amount),
  auto: item.auto,
  categoryId: item.categoryId,
  count: String(item.every.count),
  kind,
  name: item.name,
  subcategoryId: item.subcategoryId,
  unit: item.every.unit,
});

/** The entry form's draft for paying one date of a bill. */
export const toPayDraft = <A, C>(
  item: Parameters<typeof dueAmount>[0] & {
    accountId: A;
    categoryId: C;
    name: string;
    subcategoryId?: C;
  }
) => {
  const { accountId, categoryId, name, subcategoryId } = item;
  const amount = dueAmount(item);
  return {
    accountId,
    amount: amount === undefined ? "" : toTyped(amount),
    categoryId,
    note: name,
    subcategoryId,
  };
};

/** What the draft would save, or undefined while something is missing. */
export function readRecurring<A, C>(draft: RecurringDraft<A, C>) {
  const { accountId, auto, categoryId, subcategoryId, unit } = draft;
  const name = draft.name.trim();
  // A bill that varies has none. An automatic item needs one.
  const varies = !(draft.auto || draft.amount.trim());
  const amount = varies ? undefined : parsePeso(draft.amount);
  const count = Number(draft.count);
  if (
    !(
      name &&
      accountId &&
      categoryId &&
      (varies || (amount && amount > 0)) &&
      Number.isInteger(count) &&
      count >= 1 &&
      count <= MAX_EVERY
    )
  ) {
    return;
  }
  return {
    accountId,
    amount,
    auto,
    categoryId,
    every: { count, unit },
    name,
    subcategoryId,
  };
}
