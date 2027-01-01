import type { WithoutSystemFields } from "convex/server";
import { ConvexError } from "convex/values";
import { isDate, nextRepeat, today } from "../shared/dates";
import { MAX_NOTE } from "../shared/entry";
import { heldIn, savingsAccounts } from "../shared/goals";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { getOwned } from "./auth";

// The only module that writes transactions or an account's balance, so one
// rule holds everywhere: a balance is the sum of its account's transactions.

type Transaction = Doc<"transactions">;
type Kept = "_creationTime" | "_id" | "recurring" | "requestId" | "userId";
// What an edit can change on a row, for each kind of entry.
type Row =
  | Omit<Extract<Transaction, { kind: "transfer" }>, Kept>
  | Omit<Extract<Transaction, { categoryId: unknown }>, Kept>;

interface Shared {
  /** Whole centavos, always positive. The kind decides the direction. */
  amount: number;
  /** Accounts whose balance, corrected that day, already includes this. */
  counted?: Id<"accounts">[];
  date: string;
  note?: string;
}

export type Entry =
  | (Shared & {
      accountId: Id<"accounts">;
      categoryId: Id<"categories">;
      kind: "income" | "spending";
      /** On interest, the loan it's for. */
      loanId?: Id<"accounts">;
      subcategoryId?: Id<"categories">;
    })
  | (Shared & { from: Id<"accounts">; kind: "transfer"; to: Id<"accounts"> });

/** Saves an entry once. Returns false when a retry finds it already saved. */
export async function record(
  ctx: MutationCtx,
  userId: string,
  requestId: string,
  entry: Entry,
  recurring?: Extract<Transaction, { categoryId: unknown }>["recurring"]
) {
  if ((await findSaved(ctx, userId, requestId)).length > 0) {
    return false;
  }
  const goalId = await check(ctx, userId, entry);
  if (recurring) {
    await getOwned(ctx, userId, "recurring", recurring.id);
  }
  const rows = toRows(entry, goalId);
  await inOrder(rows, (row) =>
    insert(ctx, {
      ...row,
      ...(row.kind !== "transfer" && { recurring }),
      requestId,
      userId,
    })
  );
  await inOrder(
    rows.filter(({ accountId }) => entry.counted?.includes(accountId)),
    (row) => recount(ctx, row)
  );
  await checkLoans(ctx, rows);
  return true;
}

/** Sets an account to its real balance, as of today. */
export async function adjust(
  ctx: MutationCtx,
  userId: string,
  requestId: string,
  accountId: Id<"accounts">,
  balance: number,
  note?: string
) {
  const account = await getOwned(ctx, userId, "accounts", accountId);
  if (!Number.isSafeInteger(balance) || account.type === "loan") {
    throw new ConvexError("Enter a valid amount");
  }
  if (account.type === "goal") {
    throw new ConvexError("Use a transfer to add or take out money");
  }
  if ((await findSaved(ctx, userId, requestId)).length > 0) {
    return;
  }
  await insert(ctx, {
    accountId,
    amount: balance - account.balance,
    date: today(),
    kind: "adjustment",
    note: cleanNote(note),
    oldBalance: account.balance,
    requestId,
    userId,
  });
}

/** Changes an entry's details, but not its kind. A field left out is cleared. */
export async function edit(
  ctx: MutationCtx,
  userId: string,
  id: Id<"transactions">,
  entry: Entry
) {
  const row = await getOwned(ctx, userId, "transactions", id);
  if (row.kind !== entry.kind) {
    throw new ConvexError("Can't change the kind of a transaction");
  }
  const goalId = await check(ctx, userId, entry);
  // Both in the order toRows makes them.
  const saved = await findSaved(ctx, userId, row.requestId);
  const rows = toRows(entry, goalId);
  if (saved.length !== rows.length) {
    throw new ConvexError(
      "Can't move it into or out of a goal. Delete it, then add a new one"
    );
  }
  await inOrder(rows, async (next, i) => {
    const old = saved[i];
    if (!old) {
      throw new ConvexError("Not found");
    }
    if (old.accountId !== next.accountId) {
      const from = await ctx.db.get("accounts", old.accountId);
      // Interest saved with a payment would stay behind.
      if (from?.type === "loan") {
        throw new ConvexError("Delete it from the loan instead");
      }
    }
    const moved =
      old.accountId !== next.accountId ||
      old.amount !== next.amount ||
      old.date !== next.date;
    if (moved) {
      await shift(ctx, old, -old.amount);
    }
    await ctx.db.patch("transactions", old._id, next);
    if (moved) {
      await shift(ctx, { ...old, ...next }, next.amount);
    }
  });
  await checkLoans(ctx, [...saved, ...rows]);
  if ("recurring" in row && row.recurring) {
    await rebill(ctx, row.recurring.id, entry.amount - Math.abs(row.amount));
  }
}

/** Deletes a transaction. A transfer takes its other side with it, and a
 * loan's only transfer takes the loan. A bill's latest payment makes it due
 * again. */
export async function remove(
  ctx: MutationCtx,
  userId: string,
  id: Id<"transactions">
) {
  const row = await getOwned(ctx, userId, "transactions", id);
  const rows = await findSaved(ctx, userId, row.requestId);
  await inOrder(rows, async (old) => {
    await ctx.db.delete("transactions", old._id);
    await shift(ctx, old, -old.amount);
  });
  await checkLoans(ctx, rows, true);
  if ("recurring" in row && row.recurring) {
    await unpay(ctx, row.recurring, Math.abs(row.amount));
  }
}

/** Deletes an account that no entry uses. Its own corrections go with it. */
export async function removeAccount(
  ctx: MutationCtx,
  userId: string,
  id: Id<"accounts">
) {
  await getOwned(ctx, userId, "accounts", id);
  const used = await ctx.db
    .query("transactions")
    .withIndex("by_account_kind_date", (q) =>
      // Every other kind sorts after it.
      q.eq("accountId", id).gt("kind", "adjustment")
    )
    .first();
  if (used) {
    throw new ConvexError("It has transactions, so it can't be deleted");
  }
  const goals = await goalMoney(ctx, await accountsOf(ctx, userId));
  if ([...goals.values()].some((held) => held.has(id))) {
    throw new ConvexError("A goal used it, so it can't be deleted");
  }
  const corrections = await rowsOf(ctx, id);
  await Promise.all(
    corrections.map(({ _id }) => ctx.db.delete("transactions", _id))
  );
  await ctx.db.delete("accounts", id);
}

const rowsOf = (ctx: QueryCtx, id: Id<"accounts">) =>
  ctx.db
    .query("transactions")
    .withIndex("by_account_date", (q) => q.eq("accountId", id))
    .collect();

export const accountsOf = (ctx: QueryCtx, userId: string) =>
  ctx.db
    .query("accounts")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

/** What each goal has in each account it ever used. */
export async function goalMoney(ctx: QueryCtx, accounts: Doc<"accounts">[]) {
  const goals = accounts.filter(({ type }) => type === "goal");
  return new Map(
    await Promise.all(
      goals.map(
        async ({ _id }) =>
          [_id, heldIn(transfers(await rowsOf(ctx, _id)))] as const
      )
    )
  );
}

const transfers = (rows: Transaction[]) =>
  rows.flatMap((row) => (row.kind === "transfer" ? [row] : []));

type Installment = NonNullable<Doc<"recurring">["installment"]>;

/** An installment after `amount` more is billed, using up some payments. It has
 * ended when `unbilled` is 0. Its other fields stay, so fixing a typo that
 * ended it early picks up where it was. */
export function bill(
  { count, left, unbilled }: Installment,
  amount: number,
  payments: number
): Installment {
  const rest = unbilled - amount;
  if (rest < 0) {
    throw new ConvexError("That's more than what's left to pay");
  }
  return {
    count,
    left: Math.min(count, Math.max(rest === 0 ? 0 : 1, left - payments)),
    unbilled: rest,
  };
}

// An installment's total is fixed, so what one payment gains, the rest lose. One
// that was stopped stays as it was.
async function rebill(ctx: MutationCtx, id: Id<"recurring">, change: number) {
  const item = await ctx.db.get("recurring", id);
  if (item?.nextDate && item.installment) {
    const installment = bill(item.installment, change, 0);
    await ctx.db.patch("recurring", id, { installment });
  }
}

// Puts a bill back to a date whose payment was deleted, if it's the last one
// handled. An automatic item stays, or its job would post the date again.
async function unpay(
  ctx: MutationCtx,
  { dueDate, id }: { dueDate: string; id: Id<"recurring"> },
  amount: number
) {
  const item = await ctx.db.get("recurring", id);
  if (
    item?.nextDate &&
    !item.auto &&
    item.nextDate === nextRepeat(item.startDate, item.every, dueDate) &&
    !(await ctx.db
      .query("transactions")
      .withIndex("by_recurring", (q) =>
        q.eq("recurring.id", id).gt("recurring.dueDate", dueDate)
      )
      .first())
  ) {
    await ctx.db.patch("recurring", id, {
      installment: item.installment && bill(item.installment, 0 - amount, -1),
      nextDate: dueDate,
    });
  }
}

/** Keeps what a goal has in each account at ₱0 or more. Keeps each loan to one
 * transfer, then repayments and write-offs of up to that much, with a schedule
 * that adds up to it. Otherwise what's owed, the original amount, and due dates
 * go wrong. */
async function checkLoans(
  ctx: MutationCtx,
  changed: { accountId: Id<"accounts"> }[],
  removed = false
) {
  const ids = new Set(changed.map(({ accountId }) => accountId));
  await Promise.all(
    [...ids].map(async (id) => {
      const loan = await ctx.db.get("accounts", id);
      if (loan?.type !== "loan") {
        await checkGoal(ctx, loan);
        return;
      }
      const [first, ...rest] = await rowsOf(ctx, id);
      if (removed && !first) {
        const interest = await ctx.db
          .query("transactions")
          .withIndex("by_loan", (q) => q.eq("loanId", id))
          .first();
        if (!interest) {
          await ctx.db.delete("accounts", id);
          return;
        }
      }
      const sign = loan.direction === "lent" ? 1 : -1;
      if (
        first?.kind !== "transfer" ||
        first.amount * sign < 0 ||
        rest.some(({ amount }) => amount * sign > 0)
      ) {
        throw new ConvexError(
          removed
            ? "Delete the loan's payments first"
            : "A loan starts with one transfer, before its payments"
        );
      }
      if (loan.balance * sign < 0) {
        throw new ConvexError("Payments can't be more than the loan");
      }
      if (!fits(loan.schedule, first.amount * sign)) {
        throw new ConvexError("The schedule must add up to the loan");
      }
    })
  );
}

async function checkGoal(ctx: MutationCtx, account: Doc<"accounts"> | null) {
  const held = account && (await goalMoney(ctx, [account])).get(account._id);
  for (const [id, amount] of held ?? []) {
    if (amount < 0) {
      throw new ConvexError("That's more than the goal has in that account");
    }
    // Undoing a withdrawal would hide the money there.
    // biome-ignore lint/performance/noAwaitInLoops: a goal rarely uses two.
    if (amount > 0 && (await ctx.db.get("accounts", id))?.archived) {
      throw new ConvexError("Restore this account first");
    }
  }
}

/** Whether a schedule is empty, or adds up to the loan. */
const fits = (schedule: { amount: number; date: string }[], total: number) =>
  schedule.length === 0 ||
  (schedule.every(
    ({ amount, date }) =>
      Number.isSafeInteger(amount) && amount > 0 && isDate(date)
  ) &&
    schedule.reduce((sum, { amount }) => sum + amount, 0) === total);

// Changes a balance by `delta` at a row's place in its account's history. A
// later adjustment already matched the real balance, so it takes the change
// instead, and the balance stays right.
async function shift(
  ctx: MutationCtx,
  {
    _creationTime,
    accountId,
    date,
  }: Pick<Transaction, "_creationTime" | "accountId" | "date">,
  delta: number
) {
  const account = await ctx.db.get("accounts", accountId);
  if (!account || account.archived) {
    throw new ConvexError("Restore this account first");
  }
  const sameDay = await ctx.db
    .query("transactions")
    .withIndex("by_account_kind_date", (q) =>
      q
        .eq("accountId", accountId)
        .eq("kind", "adjustment")
        .eq("date", date)
        .gt("_creationTime", _creationTime)
    )
    .first();
  const adjustment =
    sameDay ??
    (await ctx.db
      .query("transactions")
      .withIndex("by_account_kind_date", (q) =>
        q.eq("accountId", accountId).eq("kind", "adjustment").gt("date", date)
      )
      .first());
  if (adjustment) {
    await ctx.db.patch("transactions", adjustment._id, {
      amount: adjustment.amount - delta,
    });
  } else {
    await ctx.db.patch("accounts", accountId, {
      balance: account.balance + delta,
    });
  }
}

// Undoes what a new row did to its account's balance, by moving that day's last
// correction after it. Then later edits to the row don't change the balance
// either.
async function recount(
  ctx: MutationCtx,
  { accountId, amount, date }: Pick<Row, "accountId" | "amount" | "date">
) {
  const correction = await ctx.db
    .query("transactions")
    .withIndex("by_account_kind_date", (q) =>
      q.eq("accountId", accountId).eq("kind", "adjustment").eq("date", date)
    )
    .order("desc")
    .first();
  if (correction) {
    const { _creationTime, _id, ...fields } = correction;
    await ctx.db.delete("transactions", _id);
    await shift(ctx, correction, -correction.amount);
    await insert(ctx, { ...fields, amount: correction.amount - amount });
  }
}

async function insert(
  ctx: MutationCtx,
  fields: WithoutSystemFields<Transaction>
) {
  const row = await ctx.db.get(
    "transactions",
    await ctx.db.insert("transactions", fields)
  );
  if (row) {
    await shift(ctx, row, row.amount);
  }
}

// One at a time, because two rows can change the same account.
async function inOrder<T>(
  items: T[],
  step: (item: T, index: number) => Promise<void>
) {
  for (const [index, item] of items.entries()) {
    // biome-ignore lint/performance/noAwaitInLoops: order matters, see above.
    await step(item, index);
  }
}

/** What one save wrote: both sides of a transfer, or one row. */
export function findSaved(ctx: QueryCtx, userId: string, requestId: string) {
  return ctx.db
    .query("transactions")
    .withIndex("by_user_request", (q) =>
      q.eq("userId", userId).eq("requestId", requestId)
    )
    .collect();
}

function cleanNote(text?: string) {
  const note = text?.trim() || undefined;
  if (note && note.length > MAX_NOTE) {
    throw new ConvexError(`Keep the note under ${MAX_NOTE} characters`);
  }
  return note;
}

// Names every optional field, so editing one to empty clears it. Money for a goal
// stays in its account, so only the goal gets a row.
function toRows(entry: Entry, goalId?: Id<"accounts">): Row[] {
  const { amount, date } = entry;
  const note = cleanNote(entry.note);
  if (entry.kind === "transfer") {
    const { from, kind, to } = entry;
    const side = { date, kind, note };
    const rows = [
      { ...side, accountId: from, amount: -amount, otherAccountId: to },
      { ...side, accountId: to, amount, otherAccountId: from },
    ];
    return goalId ? rows.filter((row) => row.accountId === goalId) : rows;
  }
  const { accountId, categoryId, kind, loanId, subcategoryId } = entry;
  return [
    {
      accountId,
      amount: kind === "spending" ? -amount : amount,
      categoryId,
      date,
      kind,
      loanId,
      note,
      subcategoryId,
    },
  ];
}

/** Refuses an entry that breaks a rule. Returns the goal it's for, if any. */
async function check(
  ctx: MutationCtx,
  userId: string,
  entry: Entry
): Promise<Id<"accounts"> | undefined> {
  if (!Number.isSafeInteger(entry.amount) || entry.amount <= 0) {
    throw new ConvexError("Enter an amount greater than zero");
  }
  if (!isDate(entry.date) || entry.date > today()) {
    throw new ConvexError("Choose today or an earlier date");
  }
  if (entry.kind !== "transfer") {
    await checkLabeled(ctx, userId, entry);
    return;
  }
  return await checkTransfer(ctx, userId, entry);
}

async function checkTransfer(
  ctx: MutationCtx,
  userId: string,
  entry: Extract<Entry, { kind: "transfer" }>
) {
  if (entry.from === entry.to) {
    throw new ConvexError("Choose two different accounts");
  }
  const from = await getOwned(ctx, userId, "accounts", entry.from);
  const to = await getOwned(ctx, userId, "accounts", entry.to);
  if (from.type === "loan" && to.type === "loan") {
    throw new ConvexError("Choose the account the money used");
  }
  const goal = [from, to].find(({ type }) => type === "goal");
  const holder = goal === from ? to : from;
  if (goal && savingsAccounts([holder]).length === 0) {
    throw new ConvexError("Choose a cash or debit account");
  }
  return goal?._id;
}

async function checkLabeled(
  ctx: MutationCtx,
  userId: string,
  entry: Extract<Entry, { categoryId: unknown }>
) {
  const account = await getOwned(ctx, userId, "accounts", entry.accountId);
  if (account.type === "goal") {
    throw new ConvexError("Move the money out of the goal first");
  }
  if (entry.loanId) {
    const loan = await getOwned(ctx, userId, "accounts", entry.loanId);
    const lent = loan.type === "loan" && loan.direction === "lent";
    if (
      loan.type !== "loan" ||
      account.type === "loan" ||
      entry.kind !== (lent ? "income" : "spending")
    ) {
      throw new ConvexError("Choose a loan, and the account the interest used");
    }
  }
  if ((await checkCategory(ctx, userId, entry)).kind !== entry.kind) {
    throw new ConvexError("Choose a category");
  }
}

/** The top-level category, once its sub-category is known to be inside it. */
export async function checkCategory(
  ctx: MutationCtx,
  userId: string,
  {
    categoryId,
    subcategoryId,
  }: { categoryId: Id<"categories">; subcategoryId?: Id<"categories"> }
) {
  const category = await getOwned(ctx, userId, "categories", categoryId);
  const sub =
    subcategoryId && (await getOwned(ctx, userId, "categories", subcategoryId));
  if (category.parentId || (sub && sub.parentId !== categoryId)) {
    throw new ConvexError("Choose a category");
  }
  return category;
}
