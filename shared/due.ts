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
  return {
    closedOn: dayInMonth(year, closed, statementDay),
    dueOn: dayInMonth(
      year,
      dueDay > statementDay ? closed : closed + 1,
      dueDay
    ),
  };
}

/** What's left to pay on a card's last statement. `since` is the card's
 * transactions dated after it closed. */
export function statementDue(
  balance: number,
  since: { amount: number; kind: string }[],
  bank: { balance?: number; minimum?: number } = {}
) {
  const changed = since.reduce((sum, { amount }) => sum + amount, 0);
  const paid = since.reduce(
    (sum, { amount, kind }) =>
      kind === "transfer" && amount > 0 ? sum + amount : sum,
    0
  );
  const statement = bank.balance ?? changed - balance;
  return {
    full: Math.max(0, statement - paid),
    minimum: Math.max(0, (bank.minimum ?? 0) - paid),
  };
}

/** What a loan should have paid by `day` and hasn't. Payments cover the oldest
 * dates first, so what's still owed belongs to the latest ones. */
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
