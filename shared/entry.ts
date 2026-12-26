import { useState } from "react";
import { isEveryday } from "./accounts";
import { subsOf } from "./categories";
import { toTyped } from "./format";
import { evaluate } from "./keypad";

// The entry form's state, the same on both apps.

export const MAX_NOTE = 200;

interface Account {
  _id: string;
  archived: boolean;
  type: string;
}

interface Category {
  _id: string;
  archived: boolean;
  kind: "income" | "spending";
  parentId?: string;
}

/** What every entry form holds. */
export interface BaseDraft {
  /** The typed math, such as "4+7". */
  amount: string;
  /** Missing means today, even when the form stays open past midnight. */
  date?: string;
  note: string;
}

interface Draft<A, C> extends BaseDraft {
  accountId?: A;
  categoryId: C;
  subcategoryId?: C;
}

/** A form's draft, and what its amount and date come to. */
export function useDraft<D extends BaseDraft>(initial: D, today: string) {
  const [draft, setDraft] = useState(initial);
  return {
    amount: evaluate(draft.amount),
    date: draft.date ?? today,
    draft,
    set: (patch: Partial<D>) =>
      setDraft((current) => ({ ...current, ...patch })),
  };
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
  const form = useDraft(initial, today);
  const { amount, date, draft } = form;
  const open = accounts.filter(
    (choice) => !choice.archived && isEveryday(choice)
  );
  const category = categories.find(({ _id }) => _id === draft.categoryId);
  // Income rarely goes to a card, so start from the last bank or cash used.
  const usual =
    category?.kind === "income"
      ? open.filter(({ type }) => type !== "credit")
      : open;
  const account =
    accounts.find(({ _id }) => _id === draft.accountId) ??
    usual.find(({ _id }) => _id === lastAccountId) ??
    usual.at(0) ??
    open.at(0);
  return {
    ...form,
    account,
    category,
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
    /** Keeps an archived one that the entry already has. */
    subs: categories.filter(
      (sub) =>
        sub._id === draft.subcategoryId ||
        subsOf(categories, draft.categoryId).includes(sub)
    ),
  };
}
