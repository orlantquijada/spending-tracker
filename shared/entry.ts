import { useState } from "react";
import { subsOf } from "./categories";
import { toTyped } from "./format";
import { evaluate } from "./keypad";

// The entry form's state, the same on both apps.

export const MAX_NOTE = 200;

interface Account {
  _id: string;
  archived: boolean;
}

interface Category {
  _id: string;
  archived: boolean;
  kind: "income" | "spending";
  parentId?: string;
}

interface Draft<A, C> {
  accountId?: A;
  /** The typed math, such as "4+7". */
  amount: string;
  categoryId: C;
  /** Missing means today, even when the form stays open past midnight. */
  date?: string;
  note: string;
  subcategoryId?: C;
}

/** The draft of a saved entry, for editing it. */
export const toDraft = <A, C>(row: {
  accountId: A;
  amount: number;
  categoryId: C;
  date: string;
  note?: string;
  subcategoryId?: C;
}): Draft<A, C> => ({
  accountId: row.accountId,
  amount: toTyped(Math.abs(row.amount)),
  categoryId: row.categoryId,
  date: row.date,
  note: row.note ?? "",
  subcategoryId: row.subcategoryId,
});

export function useEntry<A extends Account, C extends Category>({
  accounts,
  categories,
  initial,
  lastAccountId,
  today,
}: {
  accounts: A[];
  categories: C[];
  initial: Draft<A["_id"], C["_id"]>;
  /** The account this device used last. */
  lastAccountId: string | null;
  today: string;
}) {
  const [draft, setDraft] = useState(initial);
  const set = (patch: Partial<typeof draft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  const open = accounts.filter(({ archived }) => !archived);
  const account =
    accounts.find(({ _id }) => _id === draft.accountId) ??
    open.find(({ _id }) => _id === lastAccountId) ??
    open.at(0);
  const category = categories.find(({ _id }) => _id === draft.categoryId);
  const amount = evaluate(draft.amount);
  const date = draft.date ?? today;
  return {
    account,
    amount,
    category,
    date,
    draft,
    /** What to save, or undefined while something is missing. */
    entry:
      account && category && amount !== undefined && amount > 0
        ? {
            accountId: account._id as A["_id"],
            amount,
            categoryId: category._id as C["_id"],
            date,
            kind: category.kind,
            note: draft.note,
            subcategoryId: draft.subcategoryId,
          }
        : undefined,
    openAccounts: open,
    set,
    /** Keeps an archived one that the entry already has. */
    subs: categories.filter(
      (sub) =>
        sub._id === draft.subcategoryId ||
        subsOf(categories, draft.categoryId).includes(sub)
    ),
  };
}
