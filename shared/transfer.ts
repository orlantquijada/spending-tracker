import type { Id } from "../convex/_generated/dataModel";
import type { AccountType } from "./accounts";
import { canHaveFee, isEveryday } from "./accounts";
import type { BaseDraft, Counted } from "./entry";
import { useCounted, useDraft } from "./entry";
import { formatPeso, parsePeso, toTyped } from "./format";
import { goalState } from "./goals";

// The transfer form's state, the same on both apps. Paying a card is a transfer
// to it.

interface Account extends Counted {
  archived: boolean;
  card?: { ask: boolean; full: number; minimum: number };
  /** On a goal, with `endDate` and `plan`. */
  endDate?: string;
  /** On a goal, where its money is, the most first. */
  held: readonly { accountId: Id<"accounts">; amount: number }[];
  lastFees?: Record<string, number>;
  plan?: { date: string; saved: number };
  target?: number;
}

interface Draft<A> extends BaseDraft {
  /** Missing until someone types one. */
  fee?: string;
  from?: A;
  to?: A;
}

/** The draft of a saved transfer, from the row of either account. */
export function toTransferDraft<A>(row: {
  accountId: A;
  amount: number;
  date: string;
  fee?: number;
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
    fee: typedFee(row.fee),
    from,
    note: row.note ?? "",
    to,
  };
}

const typedFee = (fee = 0) => (fee > 0 ? toTyped(fee) : "");

interface FeeAccount {
  _id: string;
  lastFees?: Record<string, number>;
  name: string;
  type: AccountType;
}

/** The fee field: what it shows, what that saves, and what leaves the account.
 * It starts as the last fee between these two, because a fee depends on both. */
export function transferFee(
  typed: string | undefined,
  amount = 0,
  from?: FeeAccount,
  to?: FeeAccount
) {
  if (!(from && canHaveFee(from, to))) {
    return { fee: 0, field: undefined };
  }
  const text = typed ?? typedFee(from.lastFees?.[to?._id ?? ""]);
  const fee = parsePeso(text || "0");
  const valid = fee !== undefined && fee >= 0;
  return {
    /** Undefined when what's typed isn't a fee. */
    fee: valid ? fee : undefined,
    field: {
      detail:
        valid && fee > 0 && amount > 0
          ? `${formatPeso(amount + fee)} leaves ${from.name}`
          : undefined,
      text,
    },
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

export function transferTitle(
  from?: Pick<Account, "type">,
  to?: Pick<Account, "type">
) {
  if (from?.type === "loan" || to?.type === "loan") {
    return "Loan payment";
  }
  if (from?.type === "goal") {
    return "Take out";
  }
  if (to?.type === "goal") {
    return "Set aside";
  }
  return to?.type === "credit" ? "Pay card" : "Transfer";
}

/** Says that a goal's money doesn't leave its account. */
function goalHint(
  from?: Pick<Account, "name" | "type">,
  to?: Pick<Account, "name" | "type">
) {
  if (!(from && to)) {
    return;
  }
  if (to.type === "goal") {
    return `The money stays in ${from.name}, set aside for ${to.name}.`;
  }
  return from.type === "goal"
    ? `The money is already in ${to.name}. This frees it to spend.`
    : undefined;
}

type Side = Pick<Account, "_id" | "held" | "type">;

/** Whether a transfer can go between these. A goal works only with cash and
 * debit, and its money can only go back to where it is. */
export function canPair(from?: Side, to?: Side) {
  const holds = (side?: Side) =>
    !side || side.type === "cash" || side.type === "debit";
  if (from?.type === "goal") {
    return (
      holds(to) &&
      from.held.some(({ accountId }) => !to || accountId === to._id)
    );
  }
  return to?.type !== "goal" || holds(from);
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
  const toId = draft.to ?? from?.held.at(0)?.accountId;
  const to = accounts.find(({ _id }) => _id === toId);
  const hint = goalHint(from, to);
  const { asked, counted } = useCounted(
    accounts,
    // A goal never changes the other account's balance.
    hint ? [] : [from, to],
    initial,
    form
  );
  // A saved one can't move into or out of a goal.
  const isSaved = initial.date !== undefined;
  const wasGoal = (side: "from" | "to") =>
    accounts.find(({ _id }) => _id === initial[side])?.type === "goal";
  const fits = (side: "from" | "to", { type }: A) =>
    !isSaved || (type === "goal") === wasGoal(side);
  const { fee, field } = transferFee(draft.fee, amount, from, to);
  return {
    ...form,
    asked,
    /** Whether one side can be a new account. A goal's money can only go back
     * to where it is. */
    canAdd: (side: "from" | "to") =>
      !((isSaved && wasGoal(side)) || (side === "to" && from?.type === "goal")),
    /** Only for a new one. A saved one already changed the balance. */
    choices: to && !isSaved ? payChoices(to, today) : [],
    /** What to save, or undefined while something is missing. */
    entry:
      from &&
      to &&
      from !== to &&
      amount !== undefined &&
      amount > 0 &&
      fee !== undefined
        ? {
            amount,
            counted,
            date,
            fee,
            from: from._id,
            kind: "transfer" as const,
            note: draft.note,
            to: to._id,
          }
        : undefined,
    /** Missing when this transfer can't have one. */
    feeField: field,
    from,
    hint,
    /** What one side can pick from. */
    options: (side: "from" | "to") =>
      openAccounts.filter((account) =>
        side === "from"
          ? account === from || (fits(side, account) && canPair(account, to))
          : account === to || (fits(side, account) && canPair(from, account))
      ),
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
