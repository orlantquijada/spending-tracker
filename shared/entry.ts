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
  name: string;
  type: string;
}

interface Category {
  _id: string;
  archived: boolean;
  kind: "income" | "spending";
  parentId?: string;
}

/** What an entry was for, and the account it used. */
interface Used<A, C> {
  accountId: A;
  categoryId: C;
  subcategoryId?: C;
}

/** The account most of the last three used. The newest wins a tie. */
function usualOf<A>(rows: { accountId: A }[]) {
  const [first, second, third] = rows.map(({ accountId }) => accountId);
  return second !== undefined && second === third ? second : first;
}

/** Where an entry should start. Lunch is often cash and delivery GCash, so the
 * sub-category says more than the category. `recent` is newest first. */
export function usualAccountId<A, C>(
  recent: Used<A, C>[],
  { categoryId, subcategoryId }: { categoryId: C; subcategoryId?: C }
) {
  const same = recent.filter((row) => row.categoryId === categoryId);
  return (
    usualOf(same.filter((row) => row.subcategoryId === subcategoryId)) ??
    usualOf(same)
  );
}

const SHOWN = 3;

// ponytail: letters stand in for width, since a cut name says nothing. Measure
// the names if a phone ever cuts one that should fit.
const ROOM = 38;
const roomFor = ({ name }: { name: string }) => name.length + 5;

/** The accounts to show on the form: the chosen one, and the most used that fit
 * beside it on one line. */
export function shownAccounts<A extends { _id: string; name: string }>(
  open: A[],
  recent: { accountId: string }[],
  chosen?: A
) {
  const uses = ({ _id }: A) =>
    recent.filter(({ accountId }) => accountId === _id).length;
  // An entry being edited can be on an archived account.
  const all = chosen && !open.includes(chosen) ? [...open, chosen] : open;
  // Android's engine has no toSorted.
  const ranked = [...all].sort((a, b) => uses(b) - uses(a));
  const shown = new Set(chosen && [chosen]);
  let room = ROOM - (chosen ? roomFor(chosen) : 0);
  for (const choice of ranked) {
    if (shown.size < SHOWN && !shown.has(choice) && roomFor(choice) <= room) {
      shown.add(choice);
      room -= roomFor(choice);
    }
  }
  // In their usual order, so the buttons stay where fingers expect them.
  return all.filter((choice) => shown.has(choice));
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
  recent,
  today,
}: {
  accounts: A[];
  categories: C[];
  initial: Draft<A["_id"], C["_id"]>;
  /** The account this device used last. */
  lastAccountId: string | null;
  /** Newest first. */
  recent: Used<A["_id"], C["_id"]>[];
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
  const usualId = usualAccountId(
    recent.filter((row) => usual.some(({ _id }) => _id === row.accountId)),
    draft
  );
  const account =
    accounts.find(({ _id }) => _id === draft.accountId) ??
    usual.find(({ _id }) => _id === usualId) ??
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
    shownAccounts: shownAccounts(open, recent, account),
    /** Keeps an archived one that the entry already has. */
    subs: categories.filter(
      (sub) =>
        sub._id === draft.subcategoryId ||
        subsOf(categories, draft.categoryId).includes(sub)
    ),
  };
}
