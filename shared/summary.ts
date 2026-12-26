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
