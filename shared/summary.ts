import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useLatest } from "./use-latest";

// Where a month's money went, by category or by account.

interface Sum {
  accountId: string;
  amount: number;
  categoryId: string;
}

export type By = "account" | "category";

export interface Group {
  amount: number;
  id: string;
  /** The same money the other way: a category's accounts, or the reverse. */
  parts: { amount: number; id: string }[];
}

const largestFirst = (a: { amount: number }, b: { amount: number }) =>
  b.amount - a.amount;

/** A part of a total: "42%", or "<1%". */
export function formatShare(amount: number, total: number) {
  const percent = Math.round((amount / total) * 100);
  return percent === 0 && amount > 0 ? "<1%" : `${percent}%`;
}

/** One kind's sums grouped, largest first. */
export function groupSums(sums: Sum[], by: By): Group[] {
  const groups = new Map<string, Group>();
  for (const { accountId, amount, categoryId } of sums) {
    const [id, other] =
      by === "account" ? [accountId, categoryId] : [categoryId, accountId];
    const group = groups.get(id) ?? { amount: 0, id, parts: [] };
    group.amount += amount;
    group.parts.push({ amount, id: other });
    groups.set(id, group);
  }
  // Android's engine has no toSorted. These arrays are new, so sort can't change
  // the caller's.
  for (const { parts } of groups.values()) {
    parts.sort(largestFirst);
  }
  return [...groups.values()].sort(largestFirst);
}

/** A month's numbers for spending or income. Keeps the last month's while
 * online so switching months doesn't blink; clears them offline because an
 * uncached month may never load. */
export function useMonthSummary(
  month: string,
  kind: "income" | "spending",
  offline: boolean
) {
  const loaded = useQuery(api.transactions.summary, { month });
  const summary = useLatest(loaded, !offline);
  const sums = summary?.filter((sum) => sum.kind === kind);
  const byCategory = groupSums(sums ?? [], "category");
  const byAccount = groupSums(sums ?? [], "account");
  return {
    byAccount,
    byCategory,
    empty: Boolean(loaded) && sums?.length === 0,
    loaded: loaded !== undefined,
    most: byCategory.at(0)?.amount ?? 0,
    ready: summary !== undefined,
    total: byCategory.reduce((sum, { amount }) => sum + amount, 0),
  };
}
