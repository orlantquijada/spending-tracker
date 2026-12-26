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

export type Entry =
  | (Shared & {
      accountId: Id<"accounts">;
      categoryId: Id<"categories">;
      kind: "income" | "spending";
      subcategoryId?: Id<"categories">;
    })
  | (Shared & { from: Id<"accounts">; kind: "transfer"; to: Id<"accounts"> });

/** Saves entries together, once. Returns false when a retry finds them already
 * saved. Only convex/recurring.ts passes `recurring`. */
export async function record(
  ctx: MutationCtx,
  userId: string,
  requestId: string,
  entries: Entry[],
  recurring?: { dueDate: string; id: Id<"recurring"> }
) {
  if ((await findSaved(ctx, userId, requestId)).length > 0) {
    return false;
  }
  await Promise.all(entries.map((entry) => check(ctx, userId, entry)));
  await inOrder(entries.flatMap(toRows), (row) =>
    insert(ctx, {
      ...row,
      ...(row.kind !== "transfer" && { recurring }),
      requestId,
      userId,
    })
  );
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
  const account = await getOwned(ctx, userId, accountId);
  if (!Number.isSafeInteger(balance)) {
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

/** Changes an entry's details. Its kind and recurring item stay the same. */
export async function edit(
  ctx: MutationCtx,
  userId: string,
  id: Id<"transactions">,
  entry: Entry
) {
  const row = await getOwned(ctx, userId, id);
  if (row.kind !== entry.kind) {
    throw new ConvexError("Can't change the kind of a transaction");
  }
  await check(ctx, userId, entry);
  const saved = await findSaved(ctx, userId, row.requestId);
  // Money out first, to line up with toRows.
  const sides = saved
    .filter(({ kind }) => kind === "transfer")
    .sort((a, b) => a.amount - b.amount);
  await inOrder(toRows(entry), async (next, i) => {
    const old = row.kind === "transfer" ? sides[i] : row;
    const moved =
      old.accountId !== next.accountId ||
      old.amount !== next.amount ||
      old.date !== next.date;
    if (moved) {
      await shift(ctx, old, -old.amount);
    }
    await ctx.db.patch(old._id, next);
    if (moved) {
      await shift(ctx, { ...old, ...next }, next.amount);
    }
  });
}

/** Deletes a transaction. A transfer takes its other side with it, and any
 * interest saved with it. */
export async function remove(
  ctx: MutationCtx,
  userId: string,
  id: Id<"transactions">
) {
  const row = await getOwned(ctx, userId, id);
  const rows =
    row.kind === "transfer"
      ? await findSaved(ctx, userId, row.requestId)
      : [row];
  await inOrder(rows, async (old) => {
    await ctx.db.delete(old._id);
    await shift(ctx, old, -old.amount);
  });
}

// Changes a balance by `delta` at a row's place in its account's history. A
// later adjustment already matched the real balance, so it takes the change
// instead, and the balance stays right.
async function shift(
  ctx: MutationCtx,
  row: Pick<Transaction, "_creationTime" | "accountId" | "date">,
  delta: number
) {
  const account = await ctx.db.get(row.accountId);
  if (!account || account.archived) {
    throw new ConvexError("Restore this account first");
  }
  const adjustment = await ctx.db
    .query("transactions")
    .withIndex("by_account_kind_date", (q) =>
      q
        .eq("accountId", row.accountId)
        .eq("kind", "adjustment")
        .gte("date", row.date)
    )
    // On the same day, the one saved later is later.
    .filter((q) =>
      q.or(
        q.gt(q.field("date"), row.date),
        q.gt(q.field("_creationTime"), row._creationTime)
      )
    )
    .first();
  if (adjustment) {
    await ctx.db.patch(adjustment._id, { amount: adjustment.amount - delta });
  } else {
    await ctx.db.patch(account._id, { balance: account.balance + delta });
  }
}

async function insert(
  ctx: MutationCtx,
  fields: WithoutSystemFields<Transaction>
) {
  const row = await ctx.db.get(await ctx.db.insert("transactions", fields));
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
    await getOwned(ctx, userId, entry.from);
    await getOwned(ctx, userId, entry.to);
    return;
  }
  await getOwned(ctx, userId, entry.accountId);
  const category = await getOwned(ctx, userId, entry.categoryId);
  const sub =
    entry.subcategoryId && (await getOwned(ctx, userId, entry.subcategoryId));
  if (
    category.kind !== entry.kind ||
    category.parentId ||
    (sub && sub.parentId !== category._id)
  ) {
    throw new ConvexError("Choose a category");
  }
}
