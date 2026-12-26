import type { ConvexReactClient } from "convex/react";
import { api } from "@/convex/_generated/api";
import { today } from "./dates";
import type { ListRow } from "./transactions";

// The spreadsheet export. Adding up the Amount column for one account gives its
// balance, so a transfer is two lines, and corrections are in it too.

const HEADER =
  "Date,Type,Amount,Category,Sub-category,Account,Other account,Note";

const TYPES = {
  adjustment: "Adjustment",
  income: "Income",
  spending: "Spending",
  transfer: "Transfer",
};

// Spreadsheets run text that starts like a formula, even inside quotes.
const FORMULA = /^\s*[=+\-@]/u;

const quote = (text = "") =>
  `"${FORMULA.test(text) ? "'" : ""}${text.replaceAll('"', '""')}"`;

/** One line per row. Starts with a byte order mark, so Excel reads ₱ and ñ. */
export function toCsv(
  rows: ListRow[],
  accounts: { _id: string; name: string }[],
  categories: { _id: string; name: string }[]
) {
  const names = new Map(
    [...accounts, ...categories].map(({ _id, name }) => [_id, name])
  );
  const nameOf = (id?: string) => quote(names.get(id ?? ""));
  const lines = rows.map((row) => {
    const entry = "categoryId" in row ? row : undefined;
    return [
      row.date,
      TYPES[row.kind],
      (row.amount / 100).toFixed(2),
      nameOf(entry?.categoryId),
      nameOf(entry?.subcategoryId),
      nameOf(row.accountId),
      nameOf(row.kind === "transfer" ? row.otherAccountId : undefined),
      quote(row.note),
    ].join(",");
  });
  return `\uFEFF${[HEADER, ...lines].join("\r\n")}\r\n`;
}

const PAGE = 1000;

/** Everything logged, oldest first, as a file to save. */
export async function exportCsv(client: ConvexReactClient) {
  const rows: ListRow[] = [];
  let cursor: string | null = null;
  let done = false;
  while (!done) {
    // biome-ignore lint/performance/noAwaitInLoops: each page starts where the last one ended.
    const next: Awaited<ReturnType<typeof readPage>> = await readPage(
      client,
      cursor
    );
    rows.push(...next.page);
    cursor = next.continueCursor;
    done = next.isDone;
  }
  // Read last, so the names of anything just logged are in them.
  const [accounts, categories] = await Promise.all([
    client.query(api.accounts.list, { today: today() }),
    client.query(api.categories.list, {}),
  ]);
  return {
    name: `spending-tracker-${today()}.csv`,
    text: toCsv(rows, accounts, categories),
  };
}

const readPage = (client: ConvexReactClient, cursor: string | null) =>
  client.query(api.transactions.page, {
    paginationOpts: { cursor, numItems: PAGE },
  });
