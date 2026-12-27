import type { Every } from "./dates";
import { periodOf } from "./dates";
import { formatDate, formatPeso, parsePeso, toTyped } from "./format";

interface Budget {
  amount: number;
  categoryId: string;
  /** The current period's first and last day. */
  from: string;
  /** Set when it's for a sub-category. */
  parentId?: string;
  spent: number;
  to: string;
}

/** How a budget is doing. It's `near` from nine tenths. */
export function budgetState({
  amount,
  spent,
}: Pick<Budget, "amount" | "spent">) {
  const left = amount - spent;
  const over = left < 0;
  return {
    near: !over && spent * 10 >= amount * 9,
    over,
    /** How much of it is used, from 0 to 1. */
    share: Math.min(1, Math.max(0, spent / amount)),
    text: over ? `${formatPeso(0 - left)} over` : `${formatPeso(left)} left`,
  };
}

/** Home's one line about all the budgets. */
export function budgetsText(budgets: Pick<Budget, "amount" | "spent">[]) {
  if (budgets.length === 0) {
    return { late: false, text: "Set a limit for a category" };
  }
  const states = budgets.map(budgetState);
  const over = states.filter((state) => state.over).length;
  const near = states.filter((state) => state.near).length;
  const text = [over && `${over} over`, near && `${near} almost used up`]
    .filter(Boolean)
    .join(", ");
  return { late: over > 0, text: text || "All on track" };
}

/** Budgets with the same dates together, the soonest to end first. Each group's
 * total leaves out a sub-category's budget when its parent has one there, so
 * nothing counts twice. */
export function groupBudgets<T extends Budget>(budgets: T[]) {
  const groups = new Map<string, { from: string; group: T[]; to: string }>();
  for (const budget of budgets) {
    const { from, to } = budget;
    const key = `${to} ${from}`;
    const group = [...(groups.get(key)?.group ?? []), budget];
    groups.set(key, { from, group, to });
  }
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, { from, group, to }]) => {
      const covered = new Set(group.map(({ categoryId }) => categoryId));
      const counted = group.filter(
        ({ parentId }) => !(parentId && covered.has(parentId))
      );
      return {
        amount: counted.reduce((sum, { amount }) => sum + amount, 0),
        budgets: group,
        from,
        key,
        spent: counted.reduce((sum, { spent }) => sum + spent, 0),
        to,
      };
    });
}

/** "Dec 1 – Dec 31", or one date for a single day. */
export const formatPeriod = (
  { from, to }: { from: string; to: string },
  today: string
) =>
  from === to
    ? formatDate(from, today)
    : `${formatDate(from, today)} – ${formatDate(to, today)}`;

/** The most a period can repeat by: a year. */
export const MAX_COUNT = { day: 366, month: 12, week: 52 } as const;

export const PERIODS = [
  { label: "Weekly", value: "week" },
  { label: "Monthly", value: "month" },
  { label: "Custom", value: "custom" },
] as const;

export const UNITS = [
  { label: "Days", value: "day" },
  { label: "Weeks", value: "week" },
  { label: "Months", value: "month" },
] as const;

/** What the budget form holds while someone types. */
export interface BudgetDraft {
  amount: string;
  /** For a custom period: every `count` of `unit`. */
  count: string;
  period: (typeof PERIODS)[number]["value"];
  /** Missing means the usual one for its period. */
  startDate?: string;
  unit: Every["unit"];
}

export const EMPTY_BUDGET: BudgetDraft = {
  amount: "",
  count: "2",
  period: "month",
  unit: "week",
};

/** A budget as its form would show it. */
export const toBudgetDraft = ({
  amount,
  every: { count, unit },
  startDate,
}: {
  amount: number;
  every: Every;
  startDate: string;
}): BudgetDraft => ({
  amount: toTyped(amount),
  count: String(count),
  period: count === 1 && unit !== "day" ? unit : "custom",
  startDate,
  unit,
});

const SUNDAY = "2026-01-04";

/** The date a draft's periods count from: the one chosen, or the first of the
 * month, or this week's Sunday, or today. */
export function startOf({ period, startDate }: BudgetDraft, today: string) {
  if (startDate) {
    return startDate;
  }
  if (period === "month") {
    return `${today.slice(0, 7)}-01`;
  }
  return period === "week"
    ? periodOf(SUNDAY, { count: 1, unit: "week" }, today).from
    : today;
}

/** How often a draft repeats, or undefined when the number isn't valid. */
function readEvery({ count, period, unit }: BudgetDraft): Every | undefined {
  if (period !== "custom") {
    return { count: 1, unit: period };
  }
  const every = { count: Number(count), unit };
  return isEvery(every) ? every : undefined;
}

export const isEvery = ({ count, unit }: Every) =>
  Number.isInteger(count) && count >= 1 && count <= MAX_COUNT[unit];

/** The form's line about the draft's current period. */
export function periodText(draft: BudgetDraft, today: string) {
  const every = readEvery(draft);
  return every
    ? `This period: ${formatPeriod(periodOf(startOf(draft, today), every, today), today)}`
    : `Enter a number from 1 to ${MAX_COUNT[draft.unit]}.`;
}

/** What the draft would save, or undefined while something is missing. */
export function readBudget(draft: BudgetDraft, today: string) {
  const amount = parsePeso(draft.amount);
  const every = readEvery(draft);
  return amount && amount > 0 && every
    ? { amount, every, startDate: startOf(draft, today) }
    : undefined;
}
