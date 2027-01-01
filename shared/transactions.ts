import type { AccountType } from "./accounts";
import { formatPeso } from "./format";

interface Named {
  _id: string;
  name: string;
}

export type ListRow = {
  _id: string;
  accountId: string;
  amount: number;
  date: string;
  note?: string;
} & (
  | {
      categoryId: string;
      kind: "income" | "spending";
      subcategoryId?: string;
    }
  | { kind: "transfer"; otherAccountId: string }
  | { kind: "adjustment"; oldBalance: number }
);

const nameOf = (all: Named[], id: string | undefined) =>
  all.find(({ _id }) => _id === id)?.name;

export type Side = Named & {
  direction?: "borrowed" | "lent";
  type: AccountType;
};

/** The loan a transfer belongs to, and whether that transfer began it. */
export function loanOf<A extends Side>(row: ListRow, accounts: A[]) {
  const loan =
    row.kind === "transfer" &&
    accounts.find(
      ({ _id, type }) =>
        type === "loan" && (_id === row.accountId || _id === row.otherAccountId)
    );
  if (!loan) {
    return;
  }
  const into = (row.accountId === loan._id) === row.amount > 0;
  return { loan, starts: into === (loan.direction === "lent") };
}

function goalTitle(row: ListRow, accounts: Side[]) {
  if (row.kind !== "transfer") {
    return;
  }
  const sides = [row.accountId, row.otherAccountId];
  const goal = accounts.find(
    ({ _id, type }) => type === "goal" && sides.includes(_id)
  );
  if (!goal) {
    return;
  }
  const holder = sides.find((id) => id !== goal._id);
  const into = (row.accountId === goal._id) === row.amount > 0;
  return `${into ? "Set aside in" : "Taken out to"} ${nameOf(accounts, holder) ?? "an account"}`;
}

function loanTitle({ loan, starts }: { loan: Side; starts: boolean }) {
  const lent = loan.direction === "lent";
  if (starts) {
    return lent ? `Lent to ${loan.name}` : `Borrowed from ${loan.name}`;
  }
  return `Payment ${lent ? "from" : "to"} ${loan.name}`;
}

/** A row's title and detail. `after` is the balance after it, when known. */
export function describe(
  row: ListRow,
  accounts: (Side & { openingId?: string })[],
  categories: Named[],
  after?: number
) {
  const loan = loanOf(row, accounts);
  if (loan) {
    return { detail: row.note, title: loanTitle(loan) };
  }
  const goal = goalTitle(row, accounts);
  if (goal) {
    return { detail: row.note, title: goal };
  }
  if (row.kind === "transfer") {
    const other = nameOf(accounts, row.otherAccountId) ?? "an account";
    const out = row.amount < 0;
    const to = out ? row.otherAccountId : row.accountId;
    const paid = accounts.some(
      ({ _id, type }) => _id === to && type === "credit"
    );
    return {
      detail: row.note,
      title: `${paid ? "Payment" : "Transfer"} ${out ? "to" : "from"} ${other}`,
    };
  }
  if (row.kind === "adjustment") {
    if (accounts.some(({ openingId }) => openingId === row._id)) {
      return { detail: row.note, title: "Starting balance" };
    }
    const change =
      after === undefined
        ? undefined
        : `${formatPeso(row.oldBalance)} to ${formatPeso(after)}`;
    return {
      detail: [change, row.note].filter(Boolean).join(". "),
      title: "Balance corrected",
    };
  }
  const category = nameOf(categories, row.categoryId) ?? "Category";
  const sub = nameOf(categories, row.subcategoryId);
  return { detail: row.note, title: sub ? `${category}: ${sub}` : category };
}

/** Rows with the same date together, in the order they come. */
export function groupByDay<T extends { date: string }>(rows: T[]) {
  const days: { date: string; rows: T[] }[] = [];
  for (const row of rows) {
    const last = days.at(-1);
    if (last?.date === row.date) {
      last.rows.push(row);
    } else {
      days.push({ date: row.date, rows: [row] });
    }
  }
  return days;
}

/** The rows a list shows. A transfer is one line, and corrections hide, unless
 * the list is about one account. That line is money out, what a loan did to the
 * other account, or a goal's only row. */
export const filterRows = <T extends ListRow>(
  rows: T[],
  { account, category }: { account?: string; category?: string },
  accounts: Side[]
) =>
  rows.filter(
    (row) =>
      (account
        ? row.accountId === account
        : row.kind !== "adjustment" &&
          (row.kind !== "transfer" || showsTransfer(row, accounts))) &&
      (!category || ("categoryId" in row && row.categoryId === category))
  );

function showsTransfer(row: ListRow, accounts: Side[]) {
  const loan = loanOf(row, accounts)?.loan;
  if (loan) {
    return row.accountId !== loan._id;
  }
  const own = accounts.find(({ _id }) => _id === row.accountId);
  return own?.type === "goal" || row.amount < 0;
}

/** What a day's spending and income come to. Transfers don't count. */
export const dayTotal = (rows: ListRow[]) =>
  rows.reduce((sum, row) => ("categoryId" in row ? sum + row.amount : sum), 0);

/** What deleting a transaction does, for its confirmation. */
export function deleteText(
  kind: "payment" | "transaction" | "transfer",
  bill: boolean
) {
  if (kind === "payment") {
    return "The loan is owed this money again. Any interest saved with it goes too.";
  }
  if (kind === "transfer") {
    return "Balances go back to what they were without it. Any fee saved with it goes too.";
  }
  return `The account's balance goes back to what it was without it.${bill ? " A bill's latest payment also returns it to To do." : ""}`;
}
