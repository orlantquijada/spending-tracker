import { formatPeso } from "./format";

// How a transaction reads in a list, on the Accounts and Transactions screens.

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

/** A row's title and detail. `after` is the balance after it, when known. */
export function describe(
  row: ListRow,
  accounts: (Named & { openingId?: string; type: string })[],
  categories: Named[],
  after?: number
) {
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

/** The rows a list shows. A transfer is one line, money out, and corrections
 * hide, unless the list is about one account. */
export const filterRows = <T extends ListRow>(
  rows: T[],
  { account, category }: { account?: string; category?: string }
) =>
  rows.filter(
    (row) =>
      (account
        ? row.accountId === account
        : row.kind !== "adjustment" &&
          !(row.kind === "transfer" && row.amount > 0)) &&
      (!category || ("categoryId" in row && row.categoryId === category))
  );

/** What a day's spending and income come to. Transfers don't count. */
export const dayTotal = (rows: ListRow[]) =>
  rows.reduce((sum, row) => ("categoryId" in row ? sum + row.amount : sum), 0);
