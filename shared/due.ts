import { dayInMonth } from "./dates";

// What a card or a loan asks for, and when. Amounts are whole centavos.

/** The last card statement to close before `today`, and when it's due. */
export function lastStatement(
  { dueDay, statementDay }: { dueDay: number; statementDay: number },
  today: string
) {
  const [year, month] = today.split("-").map(Number);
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

/** What's left to pay on a card's last statement. `since` is the card's
 * transactions dated after it closed. */
export function statementDue(
  balance: number,
  since: { amount: number; kind: string }[],
  bank: { balance?: number; minimum?: number } = {}
) {
  let charged = 0;
  let paid = 0;
  for (const { amount, kind } of since) {
    charged += Math.max(0, -amount);
    paid += kind === "transfer" ? Math.max(0, amount) : 0;
  }
  // The estimate is what's owed now, minus what was charged since. Only
  // payments lower the bank's figure, because the log may be missing something.
  const left =
    bank.balance === undefined ? -balance - charged : bank.balance - paid;
  const full = Math.max(0, left);
  const minimum = Math.max(0, (bank.minimum ?? 0) - paid);
  return { full, minimum: Math.min(full, minimum) };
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
