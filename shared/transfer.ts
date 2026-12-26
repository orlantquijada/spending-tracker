import type { BaseDraft } from "./entry";
import { useDraft } from "./entry";
import { formatPeso, toTyped } from "./format";

// The transfer form's state, the same on both apps. Paying a card is a transfer
// to it.

interface Account {
  _id: string;
  archived: boolean;
  balance: number;
  card?: { ask: boolean; full: number; minimum: number };
  type: string;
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

/** The amounts people usually pay on a card, largest first. */
export function payChoices({ balance, card }: Account) {
  const choices = [
    { amount: 0 - balance, label: "Everything" },
    { amount: card && !card.ask ? card.full : 0, label: "Statement" },
    { amount: card?.minimum ?? 0, label: "Minimum" },
  ];
  return choices
    .filter(
      ({ amount }, i) =>
        amount > 0 && choices.findIndex((c) => c.amount === amount) === i
    )
    .map(({ amount, label }) => ({
      label: `${label} ${formatPeso(amount)}`,
      typed: toTyped(amount),
    }));
}

/** What to type first: the amount asked for, or a card's statement. */
export function firstTyped(account: Account | undefined, asked?: number) {
  const card = account?.card;
  const amount = asked ?? (card && !card.ask ? card.full : 0);
  return amount > 0 ? toTyped(amount) : "";
}

export function useTransfer<A extends Account>({
  accounts,
  initial,
  lastAccountId,
  today,
}: {
  accounts: A[];
  initial: Draft<A["_id"]>;
  /** The account this device used last. */
  lastAccountId: string | null;
  today: string;
}) {
  const form = useDraft(initial, today);
  const { amount, date, draft } = form;
  const openAccounts = accounts.filter(({ archived }) => !archived);
  // Money rarely leaves a card, so start from the last bank or cash used.
  const sources = openAccounts.filter(
    ({ _id, type }) => type !== "credit" && _id !== draft.to
  );
  const from =
    accounts.find(({ _id }) => _id === draft.from) ??
    sources.find(({ _id }) => _id === lastAccountId) ??
    sources.at(0);
  const to = accounts.find(({ _id }) => _id === draft.to);
  return {
    ...form,
    /** Only for a new payment. A saved one already lowered what's owed. */
    choices:
      to?.type === "credit" && initial.date === undefined ? payChoices(to) : [],
    /** What to save, or undefined while something is missing. */
    entry:
      from && to && from !== to && amount !== undefined && amount > 0
        ? {
            amount,
            date,
            from: from._id as A["_id"],
            kind: "transfer" as const,
            note: draft.note,
            to: to._id as A["_id"],
          }
        : undefined,
    from,
    openAccounts,
    /** Picking the account on the other side swaps the two. */
    pick: (side: "from" | "to", id: A["_id"]) => {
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
