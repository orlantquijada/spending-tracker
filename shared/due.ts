import type { Doc } from "../convex/_generated/dataModel";
import { dayInMonth, parts } from "./dates";

// What a card or a loan asks for, and when. Amounts are whole centavos.

/** The last card statement to close before `today`, and when it's due. */
export function lastStatement(
  { dueDay, statementDay }: { dueDay: number; statementDay: number },
  today: string
) {
  const { month, year } = parts(today);
  // The closing day itself still counts toward the statement.
  const closed =
    dayInMonth(year, month, statementDay) < today ? month : month - 1;
  const closedOn = dayInMonth(year, closed, statementDay);
  const dueOn = dayInMonth(year, closed, dueDay);
  return {
    closedOn,
    dueOn: dueOn > closedOn ? dueOn : dayInMonth(year, closed + 1, dueDay),
  };
}

/** What can still be charged. Installments that ended or stopped don't count. */
export function availableCredit(
  { balance, limit }: { balance: number; limit: number },
  items: { installment?: { unbilled: number }; nextDate?: string }[]
) {
  const unbilled = items.reduce(
    (sum, { installment, nextDate }) =>
      nextDate ? sum + (installment?.unbilled ?? 0) : sum,
    0
  );
  return limit + balance - unbilled;
}

export interface Change {
  amount: number;
  kind: Doc<"transactions">["kind"];
}

/** What's left to pay on a card's last statement. `since` is the card's
 * transactions dated after it closed, oldest first. Only payments lower the
 * bank's own figure. */
export function statementDue(
  balance: number,
  since: Change[],
  bank: { balance?: number; minimum?: number } = {}
) {
  const paid = since.reduce(
    (sum, { amount, kind }) =>
      kind === "transfer" ? sum + Math.max(0, amount) : sum,
    0
  );
  const full = Math.max(
    0,
    bank.balance === undefined
      ? estimate(balance, since, bank.minimum)
      : bank.balance - paid
  );
  const minimum = Math.max(0, (bank.minimum ?? 0) - paid);
  return { full, minimum: Math.min(full, minimum) };
}

// What was owed at closing, minus payments since. Never more than what's owed
// now, and settled once nothing is. When the log can't tell, this asks for more:
// a refund may not count as a payment, and debt that an adjustment adds may be
// from before closing. A minimum means at least that much was owed, unless the
// card's real balance was entered since.
function estimate(balance: number, since: Change[], minimum = 0) {
  const moves = since.filter(
    ({ amount, kind }) => kind !== "adjustment" || amount > 0
  );
  const closed = moves.reduce((sum, { amount }) => sum + amount, 0) - balance;
  const counted = since.some(({ kind }) => kind === "adjustment");
  let owed = counted ? closed : Math.max(closed, minimum);
  let left = owed;
  for (const { amount, kind } of moves) {
    owed -= amount;
    if (kind === "transfer" && amount > 0) {
      left -= amount;
    }
    if (owed <= 0) {
      left = Math.min(left, 0);
    }
  }
  return Math.min(left, owed);
}

/** What a loan should have paid by `day` and hasn't. Payments cover the oldest
 * dates first, so what's still owed belongs to the latest ones. The schedule
 * adds up to the amount lent, which the ledger checks. */
export function loanDue(
  owed: number,
  schedule: { amount: number; date: string }[],
  day: string
) {
  if (schedule.length === 0) {
    return 0;
  }
  const later = schedule.reduce(
    (sum, { amount, date }) => (date > day ? sum + amount : sum),
    0
  );
  return Math.max(0, owed - later);
}

/** What a loan asks for next: everything that's late, or else its next date. */
export function nextLoanDue(
  owed: number,
  schedule: { amount: number; date: string }[],
  today: string
) {
  const next = schedule
    .map(({ date }) => date)
    .sort((a, b) => a.localeCompare(b))
    .find((date) => loanDue(owed, schedule, date) > 0);
  return next
    ? {
        amount: loanDue(owed, schedule, next < today ? today : next),
        date: next,
      }
    : undefined;
}
