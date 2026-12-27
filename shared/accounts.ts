import { formatDate, formatPeso, parsePeso, toTyped } from "./format";
import { solidColors } from "./tokens";

// What the Accounts screens work out from their accounts and rows.

/** The kinds a person can add. Goals and loans have their own screens. */
export const ACCOUNT_TYPES = [
  { label: "Cash", value: "cash" },
  { label: "Debit", value: "debit" },
  { label: "Credit", value: "credit" },
] as const;

/** Whether everyday spending and income can use it. */
export const isEveryday = ({ type }: { type: string }) =>
  ACCOUNT_TYPES.some(({ value }) => value === type);

/** An account's solid color. Categories use tints, so the two look different. */
export const accountColor = (color = 11) =>
  solidColors[color] ?? solidColors[11];

// Neighbors look different, and green comes late, because net worth is green.
const DEFAULT_COLORS = [5, 1, 9, 6, 0, 2, 4, 7, 10, 8, 3, 11];

/** The color of someone's nth account, until they pick one. */
export const defaultColor = (n: number) =>
  DEFAULT_COLORS[n % DEFAULT_COLORS.length];

export type AccountType = (typeof ACCOUNT_TYPES)[number]["value"];

const GROUPS = [
  { title: "Cash and debit", types: ["cash", "debit"] },
  { title: "Credit cards", types: ["credit"] },
  { title: "Saving goals", types: ["goal"] },
  { title: "Loans", types: ["loan"] },
];

/** Accounts under a heading for each kind, without empty headings. */
export const groupAccounts = <T extends { type: string }>(accounts: T[]) =>
  GROUPS.map(({ title, types }) => ({
    accounts: accounts.filter(({ type }) => types.includes(type)),
    title,
  })).filter((group) => group.accounts.length > 0);

/** What you have, what you owe, and the difference. */
export function netWorth(accounts: { balance: number }[]) {
  const sum = (sign: number) =>
    accounts.reduce((all, { balance }) => all + Math.max(0, balance * sign), 0);
  const have = sum(1);
  const owe = sum(-1);
  return { have, owe, total: have - owe };
}

/** Adds the balance after each row. `rows` starts at the newest. Rows older
 * than the opening adjustment get none, because nobody knows it. */
export function withBalances<T extends { _id: string; amount: number }>(
  rows: T[],
  balance: number,
  openingId: string | undefined
): (T & { after?: number })[] {
  let next: number | undefined = balance;
  return rows.map((row) => {
    const after = next;
    next =
      row._id === openingId || next === undefined
        ? undefined
        : next - row.amount;
    return { ...row, after };
  });
}

export interface CardDetails {
  /** No figure yet: the card was added after its last statement closed. */
  ask: boolean;
  available: number;
  closedOn: string;
  dueOn: string;
  full: number;
  minimum: number;
}

/** What to do about a card's statement, or nothing when it's settled. */
export function cardDue(
  { ask, dueOn, full }: CardDetails,
  today: string
): { late: boolean; text: string } | undefined {
  if (ask) {
    return { late: false, text: "Enter your last statement" };
  }
  if (full === 0) {
    return;
  }
  const late = dueOn < today;
  const date = formatDate(dueOn, today);
  return {
    late,
    text: late
      ? `${formatPeso(full)} was due ${date}`
      : `Pay ${formatPeso(full)} by ${date}`,
  };
}

/** What the account form holds while someone types. */
export interface AccountDraft {
  balance: string;
  /** Only when editing. A new account gets the next color. */
  color?: number;
  dueDay: string;
  limit: string;
  name: string;
  statementDay: string;
  type: AccountType;
}

export const EMPTY_ACCOUNT: AccountDraft = {
  balance: "",
  dueDay: "",
  limit: "",
  name: "",
  statementDay: "",
  type: "cash",
};

/** People type what they owe on a card as a plain number. It's saved as a
 * negative balance. */
export const fromTyped = (type: string, amount: number) =>
  type === "credit" ? 0 - amount : amount;

const readDay = (text: string) => {
  const day = Number(text);
  return text && Number.isInteger(day) && day >= 1 && day <= 31
    ? day
    : undefined;
};

/** What the draft would save, or undefined while something is missing. An empty
 * balance is ₱0. */
export function readAccount(draft: AccountDraft) {
  const { type } = draft;
  const name = draft.name.trim();
  const typed = parsePeso(draft.balance || "0");
  if (!name || typed === undefined) {
    return;
  }
  const balance = fromTyped(type, typed);
  if (type !== "credit") {
    return { balance, name, type };
  }
  const limit = parsePeso(draft.limit);
  const statementDay = readDay(draft.statementDay);
  const dueDay = readDay(draft.dueDay);
  if (limit === undefined || limit < 0 || !(statementDay && dueDay)) {
    return;
  }
  return { balance, dueDay, limit, name, statementDay, type };
}

/** An account as its form would show it. */
export const toAccountDraft = (account: {
  color?: number;
  dueDay?: number;
  limit?: number;
  name: string;
  statementDay?: number;
  type: string;
}): AccountDraft => ({
  ...EMPTY_ACCOUNT,
  color: account.color,
  dueDay: String(account.dueDay ?? ""),
  limit: account.limit === undefined ? "" : toTyped(account.limit),
  name: account.name,
  statementDay: String(account.statementDay ?? ""),
  type: account.type === "credit" ? "credit" : "debit",
});

interface StatementDraft {
  balance: string;
  minimum: string;
}

/** The bank's figures someone already entered for the last statement. */
export function toStatementDraft(account: {
  card?: { closedOn: string };
  statement?: { balance?: number; closedOn: string; minimum?: number };
}): StatementDraft {
  const { card, statement } = account;
  const { balance, minimum } =
    statement && statement.closedOn === card?.closedOn ? statement : {};
  return {
    balance: balance === undefined ? "" : toTyped(balance),
    minimum: minimum === undefined ? "" : toTyped(minimum),
  };
}

/** What the statement draft would save, or undefined when it isn't valid. */
export function readStatement(draft: StatementDraft) {
  const balance = parsePeso(draft.balance);
  const minimum = parsePeso(draft.minimum);
  const wrong =
    (draft.balance && (balance === undefined || balance < 0)) ||
    (draft.minimum && (minimum === undefined || minimum < 0));
  return wrong ? undefined : { balance, minimum };
}
