import type { WithoutSystemFields } from "convex/server";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { getOwned } from "./auth";

// The only module that writes transactions or an account's balance, so one
// rule holds everywhere: a balance is the sum of its account's transactions.

type Transaction = Doc<"transactions">;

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
      recurring?: { dueDate: string; id: Id<"recurring"> };
      subcategoryId?: Id<"categories">;
    })
  | (Shared & { from: Id<"accounts">; kind: "transfer"; to: Id<"accounts"> });

/** Saves an entry once: a retry with the same requestId changes nothing. */
export async function record(
  ctx: MutationCtx,
  userId: string,
  requestId: string,
  entry: Entry
) {
  if (await findSaved(ctx, userId, requestId)) {
    return;
  }
  await checkLinks(ctx, userId, entry);
  await Promise.all(
    toRows(entry).map((row) => insert(ctx, { ...row, requestId, userId }))
  );
}

/** Sets an account to its real balance, as of `today`. */
export async function adjust(
  ctx: MutationCtx,
  userId: string,
  requestId: string,
  {
    accountId,
    balance,
    note,
    today,
  }: {
    accountId: Id<"accounts">;
    balance: number;
    note?: string;
    today: string;
  }
) {
  if (!Number.isSafeInteger(balance)) {
    throw new ConvexError("Enter a valid amount");
  }
  const account = await getOwned(ctx, userId, accountId);
  if (await findSaved(ctx, userId, requestId)) {
    return;
  }
  const amount = balance - account.balance;
  const kind = "adjustment";
  await insert(ctx, {
    accountId,
    amount,
    date: today,
    kind,
    note,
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
  const sides = await sidesOf(ctx, await getOwned(ctx, userId, id));
  await checkLinks(ctx, userId, entry);
  for (const [i, row] of toRows(entry).entries()) {
    const old = sides[i];
    if (old.kind !== row.kind) {
      throw new ConvexError("Can't change the kind of a transaction");
    }
    const moved =
      old.accountId !== row.accountId ||
      old.amount !== row.amount ||
      old.date !== row.date;
    // One at a time: both sides of a transfer can touch the same account.
    if (moved) {
      // biome-ignore lint/performance/noAwaitInLoops: order matters, see above.
      await shift(ctx, old, -old.amount);
    }
    await ctx.db.patch(old._id, row);
    if (moved) {
      await shift(
        ctx,
        { ...row, _creationTime: old._creationTime },
        row.amount
      );
    }
  }
}

/** Deletes a transaction, and both sides of a transfer. */
export async function remove(
  ctx: MutationCtx,
  userId: string,
  id: Id<"transactions">
) {
  const sides = await sidesOf(ctx, await getOwned(ctx, userId, id));
  await Promise.all(
    sides.map(async (row) => {
      await ctx.db.delete(row._id);
      await shift(ctx, row, -row.amount);
    })
  );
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
    .withIndex("by_account_date", (q) =>
      q.eq("accountId", row.accountId).gte("date", row.date)
    )
    .filter((q) =>
      q.and(
        q.eq(q.field("kind"), "adjustment"),
        q.or(
          q.gt(q.field("date"), row.date),
          q.gt(q.field("_creationTime"), row._creationTime)
        )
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

function findSaved(ctx: MutationCtx, userId: string, requestId: string) {
  return ctx.db
    .query("transactions")
    .withIndex("by_user_request", (q) =>
      q.eq("userId", userId).eq("requestId", requestId)
    )
    .first();
}

// A transfer's two sides, money out first. Any other kind is one row.
async function sidesOf(ctx: MutationCtx, row: Transaction) {
  if (row.kind !== "transfer") {
    return [row];
  }
  const sides = await ctx.db
    .query("transactions")
    .withIndex("by_user_request", (q) =>
      q.eq("userId", row.userId).eq("requestId", row.requestId)
    )
    .collect();
  return sides.sort((a, b) => a.amount - b.amount);
}

// Names every optional field, so editing one to empty clears it.
function toRows(entry: Entry) {
  const { amount, note } = entry;
  if (entry.kind !== "transfer") {
    const { subcategoryId } = entry;
    const signed = entry.kind === "spending" ? -amount : amount;
    return [{ ...entry, amount: signed, note, subcategoryId }];
  }
  const { date, from, kind, to } = entry;
  return [
    { accountId: from, amount: -amount, date, kind, note, otherAccountId: to },
    { accountId: to, amount, date, kind, note, otherAccountId: from },
  ];
}

async function checkLinks(ctx: MutationCtx, userId: string, entry: Entry) {
  if (!Number.isSafeInteger(entry.amount) || entry.amount <= 0) {
    throw new ConvexError("Enter an amount greater than zero");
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
