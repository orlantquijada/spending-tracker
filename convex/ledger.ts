import type { WithoutSystemFields } from "convex/server";
import { ConvexError } from "convex/values";
import { isDate, today } from "../shared/dates";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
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
  date: string;
  note?: string;
}

interface Flow extends Shared {
  accountId: Id<"accounts">;
  categoryId: Id<"categories">;
  kind: "income" | "spending";
  subcategoryId?: Id<"categories">;
}

export type Entry =
  | Flow
  | (Shared & { from: Id<"accounts">; kind: "transfer"; to: Id<"accounts"> });

/** What made a spending or income entry. Set once, so edits can't change it. */
type Source = Pick<
  Extract<Transaction, { categoryId: unknown }>,
  "loanId" | "recurring"
>;

/** Saves an entry once, with any interest paid alongside it. Returns false when
 * a retry finds it already saved. */
export async function record(
  ctx: MutationCtx,
  userId: string,
  requestId: string,
  entries: [entry: Entry, interest?: Flow],
  source: Source = {}
) {
  if ((await findSaved(ctx, userId, requestId)).length > 0) {
    return false;
  }
  await Promise.all([
    ...entries.map((entry) => entry && check(ctx, userId, entry)),
    source.loanId && getOwned(ctx, userId, "accounts", source.loanId),
    source.recurring && getOwned(ctx, userId, "recurring", source.recurring.id),
  ]);
  const rows = entries.flatMap((entry) => (entry ? toRows(entry) : []));
  await inOrder(rows, (row) =>
    insert(ctx, {
      ...row,
      ...(row.kind !== "transfer" && source),
      requestId,
      userId,
    })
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
  if ((await findSaved(ctx, userId, requestId)).length > 0) {
    return;
  }
  await insert(ctx, {
    accountId,
    amount: balance - account.balance,
    date: today(),
    kind: "adjustment",
    note,
    oldBalance: account.balance,
    requestId,
    userId,
  });
}

/** Changes an entry's details. Its kind and source stay the same. */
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
  await check(ctx, userId, entry);
  const saved = await findSaved(ctx, userId, row.requestId);
  // Money out first, to line up with toRows.
  const sides = saved
    .filter(({ kind }) => kind === "transfer")
    .sort((a, b) => a.amount - b.amount);
  const rows = toRows(entry);
  await inOrder(rows, async (next, i) => {
    const old = row.kind === "transfer" ? sides[i] : row;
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
  await checkLoans(ctx, [...sides, row, ...rows]);
  if ("recurring" in row && row.recurring) {
    await rebill(ctx, row.recurring.id, entry.amount - Math.abs(row.amount));
  }
}

/** Deletes a transaction. A transfer takes its other side with it, and any
 * interest saved with it. */
export async function remove(
  ctx: MutationCtx,
  userId: string,
  id: Id<"transactions">
) {
  const row = await getOwned(ctx, userId, "transactions", id);
  const rows =
    row.kind === "transfer"
      ? await findSaved(ctx, userId, row.requestId)
      : [row];
  await inOrder(rows, async (old) => {
    await ctx.db.delete("transactions", old._id);
    await shift(ctx, old, -old.amount);
  });
  await checkLoans(ctx, rows);
}

type Installment = NonNullable<Doc<"recurring">["installment"]>;

/** An installment after `amount` more is billed, using up some payments. It
 * ends when nothing is left to bill. */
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
    left: rest === 0 ? 0 : Math.max(1, left - payments),
    unbilled: rest,
  };
}

// An installment's total is fixed, so what one payment gains, the rest lose.
async function rebill(ctx: MutationCtx, id: Id<"recurring">, change: number) {
  const item = await ctx.db.get("recurring", id);
  if (!(item?.nextDate && item.installment)) {
    return;
  }
  const installment = bill(item.installment, change, 0);
  await ctx.db.patch("recurring", id, {
    installment,
    nextDate: installment.left === 0 ? undefined : item.nextDate,
  });
}

// A loan is one transfer, then repayments and write-offs of up to that much.
// Without this, what's owed, the original amount, and due dates go wrong.
async function checkLoans(
  ctx: MutationCtx,
  changed: { accountId: Id<"accounts"> }[]
) {
  const ids = new Set(changed.map(({ accountId }) => accountId));
  await Promise.all(
    [...ids].map(async (id) => {
      const loan = await ctx.db.get("accounts", id);
      const rows =
        loan?.type === "loan"
          ? await ctx.db
              .query("transactions")
              .withIndex("by_account_date", (q) => q.eq("accountId", id))
              .collect()
          : [];
      if (loan?.type !== "loan" || rows.length === 0) {
        return;
      }
      const sign = loan.direction === "lent" ? 1 : -1;
      const [first, ...rest] = rows.map(({ amount }) => amount * sign);
      const scheduled = loan.schedule.reduce(
        (sum, { amount }) => sum + amount,
        0
      );
      if (rest.some((amount) => amount > 0)) {
        throw new ConvexError("A loan starts with one transfer");
      }
      if (loan.balance * sign < 0) {
        throw new ConvexError("That's more than what's owed");
      }
      if (scheduled > 0 && scheduled !== first) {
        throw new ConvexError("The schedule must add up to the loan");
      }
    })
  );
}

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

function findSaved(ctx: MutationCtx, userId: string, requestId: string) {
  return ctx.db
    .query("transactions")
    .withIndex("by_user_request", (q) =>
      q.eq("userId", userId).eq("requestId", requestId)
    )
    .collect();
}

// Names every optional field, so editing one to empty clears it.
function toRows(entry: Entry): Row[] {
  const { amount, date, note } = entry;
  if (entry.kind === "transfer") {
    const { from, kind, to } = entry;
    const side = { date, kind, note };
    return [
      { ...side, accountId: from, amount: -amount, otherAccountId: to },
      { ...side, accountId: to, amount, otherAccountId: from },
    ];
  }
  const { accountId, categoryId, kind, subcategoryId } = entry;
  const signed = kind === "spending" ? -amount : amount;
  return [
    { accountId, amount: signed, categoryId, date, kind, note, subcategoryId },
  ];
}

async function check(ctx: MutationCtx, userId: string, entry: Entry) {
  if (!Number.isSafeInteger(entry.amount) || entry.amount <= 0) {
    throw new ConvexError("Enter an amount greater than zero");
  }
  if (!isDate(entry.date) || entry.date > today()) {
    throw new ConvexError("Choose today or an earlier date");
  }
  if (entry.kind === "transfer") {
    if (entry.from === entry.to) {
      throw new ConvexError("Choose two different accounts");
    }
    await getOwned(ctx, userId, "accounts", entry.from);
    await getOwned(ctx, userId, "accounts", entry.to);
    return;
  }
  await getOwned(ctx, userId, "accounts", entry.accountId);
  const category = await getOwned(ctx, userId, "categories", entry.categoryId);
  const sub =
    entry.subcategoryId &&
    (await getOwned(ctx, userId, "categories", entry.subcategoryId));
  if (
    category.kind !== entry.kind ||
    category.parentId ||
    (sub && sub.parentId !== category._id)
  ) {
    throw new ConvexError("Choose a category");
  }
}
