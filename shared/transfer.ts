import type { Id } from "../convex/_generated/dataModel";
import type { AccountType } from "./accounts";
import { isEveryday } from "./accounts";
import type { BaseDraft } from "./entry";
import { useCounted, useDraft } from "./entry";
import { formatPeso, toTyped } from "./format";
import { goalState } from "./goals";

// The transfer form's state, the same on both apps. Paying a card is a transfer
// to it.

interface Account {
  _id: Id<"accounts">;
  archived: boolean;
  balance: number;
  card?: { ask: boolean; full: number; minimum: number };
  correctedOn?: string;
  /** On a goal, with `endDate` and `plan`. */
  endDate?: string;
  name: string;
  plan?: { date: string; saved: number };
  target?: number;
  type: AccountType;
}

interface Draft<A> extends BaseDraft {
  from?: A;
  to?: A;
}

/** The draft of a saved transfer, from the row of either account. */
export function toTransferDraft<A>(row: {
  accountId: A;
  amount: number;
  date: string;
  note?: string;
  otherAccountId: A;
}): Draft<A> {
  const [from, to] =
    row.amount < 0
      ? [row.accountId, row.otherAccountId]
      : [row.otherAccountId, row.accountId];
  return {
    amount: toTyped(Math.abs(row.amount)),
    date: row.date,
    from,
    note: row.note ?? "",
    to,
  };
}

/** The amounts people usually pay on a card or add to a goal, largest first. */
export function payChoices(account: Omit<Account, "_id">, today: string) {
  return usualAmounts(account, today)
    .filter(
      ({ amount }, i, all) =>
        amount > 0 && all.findIndex((c) => c.amount === amount) === i
    )
    .map(({ amount, label }) => ({
      label: `${label} ${formatPeso(amount)}`,
      typed: toTyped(amount),
    }));
}

function usualAmounts(
  { target, ...account }: Omit<Account, "_id">,
  today: string
) {
  const { balance, card, type } = account;
  if (target !== undefined) {
    const { behind, next } = goalState({ ...account, target }, today);
    return [
      { amount: target - balance, label: "The rest" },
      { amount: next, label: "This month" },
      { amount: behind?.short ?? 0, label: "Catch up" },
    ];
  }
  return type === "credit"
    ? [
        { amount: 0 - balance, label: "Everything" },
        { amount: card && !card.ask ? card.full : 0, label: "Statement" },
        { amount: card?.minimum ?? 0, label: "Minimum" },
      ]
    : [];
}

/** What to type first: the amount asked for, or a card's statement. */
export function firstTyped(account: Account | undefined, asked?: number) {
  const card = account?.card;
  const amount = asked ?? (card && !card.ask ? card.full : 0);
  return amount > 0 ? toTyped(amount) : "";
}

/** What the form calls itself. */
export function transferTitle(
  from?: Pick<Account, "type">,
  to?: Pick<Account, "type">
) {
  if (from?.type === "loan" || to?.type === "loan") {
    return "Loan payment";
  }
  return to?.type === "credit" ? "Pay card" : "Transfer";
}

export function useTransfer<A extends Account>({
  accounts,
  initial,
  lastAccountId,
  today,
}: {
  accounts: A[];
  initial: Draft<Id<"accounts">>;
  /** The account this device used last. */
  lastAccountId: string | null;
  today: string;
}) {
  const form = useDraft(initial, today);
  const { amount, date, draft } = form;
  // A loan has its own screen for payments.
  const openAccounts = accounts.filter(
    ({ archived, type }) => !archived && type !== "loan"
  );
  // Money rarely leaves a card or a goal, so start from the last bank or cash
  // used.
  const sources = openAccounts.filter(
    (account) =>
      account.type !== "credit" &&
      isEveryday(account) &&
      account._id !== draft.to
  );
  // One the person chose is never swapped, even if it's deleted meanwhile.
  const from = draft.from
    ? accounts.find(({ _id }) => _id === draft.from)
    : (sources.find(({ _id }) => _id === lastAccountId) ?? sources.at(0));
  const to = accounts.find(({ _id }) => _id === draft.to);
  const { asked, counted } = useCounted(accounts, [from, to], initial, form);
  return {
    ...form,
    asked,
    /** Only for a new one. A saved one already changed the balance. */
    choices: to && initial.date === undefined ? payChoices(to, today) : [],
    /** What to save, or undefined while something is missing. */
    entry:
      from && to && from !== to && amount !== undefined && amount > 0
        ? {
            amount,
            counted,
            date,
            from: from._id,
            kind: "transfer" as const,
            note: draft.note,
            to: to._id,
          }
        : undefined,
    from,
    openAccounts,
    /** Picking the account on the other side swaps the two. */
    pick: (side: "from" | "to", id: Id<"accounts">) => {
      const now = { from: from?._id, to: to?._id };
      const other = side === "from" ? "to" : "from";
      form.set({
        ...now,
        [side]: id,
        ...(now[other] === id && { [other]: now[side] }),
      });
    },
    to,
  };
}
