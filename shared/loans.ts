import type { Doc } from "../convex/_generated/dataModel";
import type { AccountType } from "./accounts";
import { netWorth } from "./accounts";
import type { Every } from "./dates";
import { DAY_MS, monthsSince, nextRepeat } from "./dates";
import { nextLoanDue } from "./due";
import { formatDate, formatPeso, parsePeso, toTyped } from "./format";
import { MAX_EVERY, MAX_PAYMENTS, perPayment } from "./recurring";

// Loans: how they read, and what their forms hold. The same on both apps.

type Direction = "borrowed" | "lent";
type Schedule = { amount: number; date: string }[];

interface Loan {
  balance: number;
  direction: Direction;
  person: string;
  schedule: Schedule;
}

/** The loans among someone's accounts. */
export const loansIn = <T extends { type: AccountType }>(accounts: T[]) =>
  accounts.filter(
    (account): account is Extract<T, { type: "loan" }> =>
      account.type === "loan"
  );

/** "₱800 was due Jan 15". */
function askText({ amount, date }: Schedule[number], today: string) {
  const when = date === today ? "today" : formatDate(date, today);
  return `${formatPeso(amount)} ${date < today ? "was due" : "due"} ${when}`;
}

/** What's still owed on a loan, and what it asks for next. */
export function loanState(
  { balance, schedule }: Pick<Loan, "balance" | "schedule">,
  today: string
) {
  const owed = Math.abs(balance);
  const due = nextLoanDue(owed, schedule, today);
  const open = due ? askText(due, today) : "No due date";
  return {
    due,
    late: due !== undefined && due.date < today,
    owed,
    text: owed === 0 ? "Settled" : open,
  };
}

/** Everyone with a loan, by name, with what all of theirs come to. */
export function peopleIn<T extends Loan>(loans: T[], today: string) {
  const names = new Set(loans.map(({ person }) => person));
  return [...names]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => {
      const theirs = loans.filter(({ person }) => person === name);
      const states = theirs.map((loan) => loanState(loan, today));
      const total = theirs.reduce((sum, { balance }) => sum + balance, 0);
      // The loan that asks first speaks for the rest.
      const [first] = states
        .filter(({ due }) => due)
        .sort((a, b) => (a.due?.date ?? "").localeCompare(b.due?.date ?? ""));
      const settled = states.every(({ owed }) => owed === 0);
      return {
        late: first?.late ?? false,
        loans: theirs,
        name,
        settled,
        text: first?.text ?? (settled ? "Settled" : "No due date"),
        total,
        /** Which way the total goes. */
        way: wayText(total),
      };
    });
}

function wayText(total: number) {
  if (total === 0) {
    return "Even";
  }
  return total > 0 ? "Owes you" : "You owe";
}

/** What the open loans come to, each way. One way shows even at ₱0. */
export function loanTotals(loans: Loan[]) {
  const { have, owe } = netWorth(loans);
  return [
    { amount: have, label: "Owed to you" },
    { amount: owe, label: "You owe" },
  ].filter(({ amount }, i) => amount > 0 || (i === 0 && owe === 0));
}

/** One line about all the loans. */
export function loansText(loans: Loan[]) {
  if (loans.length === 0) {
    return "Money you lend or borrow";
  }
  const { have, owe } = netWorth(loans);
  return (
    [
      have > 0 && `${formatPeso(have)} owed to you`,
      owe > 0 && `You owe ${formatPeso(owe)}`,
    ]
      .filter(Boolean)
      .join(". ") || "All settled"
  );
}

/** A loan among a person's others: its note, or when it began. */
export function loanTitle(
  loan: {
    direction: Direction;
    note?: string;
    start?: { date: string };
  },
  today: string
) {
  return (
    loan.note ??
    `${loan.direction === "lent" ? "Lent" : "Borrowed"} ${loan.start ? formatDate(loan.start.date, today) : ""}`
  );
}

/** "₱10,000 lent Dec 15 from BPI". */
export function originText(
  loan: {
    direction: Direction;
    start?: { accountId: string; amount: number; date: string };
  },
  accounts: { _id: string; name: string }[],
  today: string
) {
  if (!loan.start) {
    return;
  }
  const { accountId, amount, date } = loan.start;
  const how = loan.direction === "lent" ? ["lent", "from"] : ["borrowed", "to"];
  const name = accounts.find(({ _id }) => _id === accountId)?.name;
  return `${formatPeso(amount)} ${how[0]} ${formatDate(date, today)} ${how[1]} ${name}`;
}

/** Each due date, soonest first, and how much of it is paid. */
export function scheduleRows(
  { balance, schedule }: Pick<Loan, "balance" | "schedule">,
  today: string
) {
  // What's still owed belongs to the latest dates.
  let owed = Math.abs(balance);
  return schedule
    .toReversed()
    .map(({ amount, date }) => {
      const left = Math.min(amount, owed);
      owed -= left;
      const late = left > 0 && date < today;
      const open = date === today ? "Due today" : "To come";
      const part = left < amount ? `${formatPeso(left)} left` : undefined;
      return {
        amount,
        date,
        late,
        text: left === 0 ? "Paid" : (part ?? (late ? "Late" : open)),
      };
    })
    .reverse();
}

interface LogRow<Id> {
  _id: Id;
  accountId: string;
  amount: number;
  categoryId?: string;
  date: string;
  kind: Doc<"transactions">["kind"];
  note?: string;
  otherAccountId?: string;
}

/** A loan's log as it reads, newest first, with what was still owed after each
 * row. Interest never changes that. */
export function toLog<Id>(
  rows: LogRow<Id>[],
  loan: { _id: string; balance: number; direction: Direction },
  names: { _id: string; name: string }[],
  today: string
) {
  const lent = loan.direction === "lent";
  const [began, gaveUp] = lent
    ? ["Lent", "Written off"]
    : ["Borrowed", "Forgiven"];
  let owed = Math.abs(loan.balance);
  return rows.map((row) => {
    const { accountId, amount, categoryId, date, kind, note } = row;
    const own = accountId === loan._id;
    const starts = own && amount > 0 === lent;
    const after = own ? owed : undefined;
    if (own) {
      owed += lent ? 0 - amount : amount;
    }
    const about = own ? (row.otherAccountId ?? categoryId) : accountId;
    const moved = starts ? began : "Payment";
    const title = kind === "transfer" ? moved : gaveUp;
    return {
      after,
      amount: Math.abs(amount),
      detail: [
        formatDate(date, today),
        names.find(({ _id }) => _id === about)?.name,
        note,
      ]
        .filter(Boolean)
        .join(". "),
      id: row._id,
      title: own ? title : "Interest",
    };
  });
}

export const DIRECTIONS = [
  { label: "I lent", value: "lent" },
  { label: "I borrowed", value: "borrowed" },
] as const;

/** When a loan should be paid back, for the form's choice. */
export const DUES = [
  { label: "No date", value: "none" },
  { label: "One date", value: "once" },
  { label: "Payments", value: "split" },
] as const;

/** What the loan form holds while someone types. */
export interface LoanDraft<A> {
  accountId?: A;
  amount: string;
  count: string;
  /** Missing means today. */
  date?: string;
  direction: Direction;
  due: (typeof DUES)[number]["value"];
  /** The first one. Missing means a month after the loan. */
  dueDate?: string;
  note: string;
  payments: string;
  person: string;
  unit: Every["unit"];
}

export const EMPTY_LOAN = {
  amount: "",
  count: "1",
  direction: "lent",
  due: "none",
  note: "",
  payments: "3",
  person: "",
  unit: "month",
} as const;

export const firstDue = (
  { date, dueDate }: { date?: string; dueDate?: string },
  today: string
) => {
  const start = date ?? today;
  return dueDate ?? nextRepeat(start, { count: 1, unit: "month" }, start);
};

/** An amount split evenly over dates. The last one also takes the rest. */
function splitLoan(
  total: number,
  count: number,
  first: string,
  every: Every
): Schedule {
  const each = perPayment({ count, total });
  let date = first;
  return Array.from({ length: count }, (_, i) => {
    date = i === 0 ? first : nextRepeat(first, every, date);
    return { amount: i === count - 1 ? total - each * i : each, date };
  });
}

/** The draft's due dates, or undefined while something is missing. */
export function readSchedule<A>(draft: LoanDraft<A>, today: string) {
  if (draft.due === "none") {
    return [];
  }
  const total = parsePeso(draft.amount) ?? 0;
  const payments = draft.due === "once" ? 1 : Number(draft.payments);
  const count = Number(draft.count);
  return Number.isInteger(payments) &&
    payments >= (draft.due === "once" ? 1 : 2) &&
    payments <= MAX_PAYMENTS &&
    total >= payments &&
    Number.isInteger(count) &&
    count >= 1 &&
    count <= MAX_EVERY
    ? splitLoan(total, payments, firstDue(draft, today), {
        count,
        unit: draft.unit,
      })
    : undefined;
}

/** What the draft would save, or undefined while something is missing. */
export function readLoan<A>(draft: LoanDraft<A>, today: string) {
  const { accountId, date = today, note } = draft;
  const amount = parsePeso(draft.amount);
  const person = draft.person.trim();
  const schedule = readSchedule(draft, today);
  return accountId && amount && amount > 0 && person && schedule
    ? { accountId, amount, date, note, person, schedule }
    : undefined;
}

/** How often a saved schedule repeats. The form only makes even ones, so its
 * first two dates tell. */
function everyOf(schedule: Schedule): Every {
  const [first, second] = schedule.map(({ date }) => date);
  if (!(first && second)) {
    return { count: 1, unit: "month" };
  }
  const months = monthsSince(first, second);
  const days = (Date.parse(second) - Date.parse(first)) / DAY_MS;
  const fits = (every: Every) => {
    const dates = splitLoan(schedule.length, schedule.length, first, every);
    return dates.every(({ date }, i) => date === schedule[i]?.date);
  };
  const monthly = { count: months, unit: "month" } as const;
  if (months > 0 && fits(monthly)) {
    return monthly;
  }
  return days % 7 === 0
    ? { count: days / 7, unit: "week" }
    : { count: days, unit: "day" };
}

/** A loan as its form would show it. */
export function toLoanDraft<A>({
  direction,
  note = "",
  person,
  schedule,
  start,
}: Loan & {
  note?: string;
  start?: { accountId: A; amount: number; date: string };
}): LoanDraft<A> {
  const { count, unit } = everyOf(schedule);
  const { length } = schedule;
  const many = length > 1 ? "split" : "once";
  return {
    accountId: start?.accountId,
    amount: start ? toTyped(start.amount) : "",
    count: String(count),
    date: start?.date,
    direction,
    due: length === 0 ? "none" : many,
    dueDate: schedule.at(0)?.date,
    note,
    payments: length > 1 ? String(length) : EMPTY_LOAN.payments,
    person,
    unit,
  };
}

/** What the payment form holds while someone types. */
export interface LoanPayDraft<A, C> {
  accountId?: A;
  amount: string;
  categoryId?: C;
  /** Missing means today. */
  date?: string;
  /** The part of `amount` that isn't the loan's. */
  interest: string;
  note: string;
}

/** The payment form for a loan. A write-off starts at everything owed. */
export function toLoanPayDraft<A, C>(
  loan: Omit<Loan, "person"> & { start?: { accountId: A } },
  categories: {
    _id: C;
    archived: boolean;
    kind: Doc<"categories">["kind"];
    name: string;
  }[],
  writeOff: boolean,
  today: string
) {
  // One that new people start with.
  const interest = categories.find(
    ({ archived, kind, name }) =>
      name === "Interest" && kind === "income" && !archived
  );
  const { due, owed } = loanState(loan, today);
  const amount = writeOff ? owed : (due?.amount ?? 0);
  return {
    accountId: loan.start?.accountId,
    amount: amount > 0 ? toTyped(amount) : "",
    categoryId:
      loan.direction === "lent" && !writeOff ? interest?._id : undefined,
    interest: "",
    note: "",
  };
}

/** The amounts people usually pay, for the form's shortcuts. */
export function loanChoices(
  loan: Pick<Loan, "balance" | "schedule">,
  today: string
) {
  const { due, owed } = loanState(loan, today);
  return [
    { amount: owed, label: "Everything" },
    ...(due && due.amount < owed ? [{ amount: due.amount, label: "Due" }] : []),
  ].map(({ amount, label }) => ({
    label: `${label} ${formatPeso(amount)}`,
    typed: toTyped(amount),
  }));
}

/** What the payment draft would save, and what to say about it. `payment` is
 * undefined while something is missing or wrong. */
export function readLoanPay<A, C>(
  draft: LoanPayDraft<A, C>,
  owed: number,
  writeOff: boolean,
  today: string
) {
  const { accountId, categoryId, date = today, note } = draft;
  const amount = parsePeso(draft.amount) ?? 0;
  const interest = writeOff ? 0 : parsePeso(draft.interest || "0");
  if (interest === undefined || interest < 0 || amount <= 0) {
    return {};
  }
  const own = amount - interest;
  if (own < 0) {
    return { text: "Interest can't be more than the payment." };
  }
  if (own > owed) {
    return {
      text: `Only ${formatPeso(owed)} is owed.${writeOff ? "" : ` If the other ${formatPeso(amount - owed)} is interest, enter it below.`}`,
    };
  }
  const needsCategory = writeOff || interest > 0;
  return {
    payment:
      (accountId || writeOff) && (categoryId || !needsCategory)
        ? { accountId, amount, categoryId, date, interest, note }
        : undefined,
    text:
      own === owed
        ? "This settles the loan."
        : `${formatPeso(owed - own)} is left after this.`,
  };
}

/** What a write-off counts as. */
export const writeOffText = (direction: Direction) =>
  direction === "lent"
    ? "This is money you won't get back. It counts as spending, and no account changes."
    : "This is money you no longer have to pay back. It counts as income, and no account changes.";

export const writeOffTitle = (direction: Direction) =>
  direction === "lent" ? "Write off" : "Mark as forgiven";
