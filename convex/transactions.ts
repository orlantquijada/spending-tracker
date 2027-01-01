import { paginationOptsValidator } from "convex/server";
import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { canHaveFee } from "../shared/accounts";
import { isDate } from "../shared/dates";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./auth";
import { feeCategory } from "./categories";
import { edit, findSaved, record, remove as removeRows } from "./ledger";

/** How far back the entry form looks for the accounts someone uses. */
const MAX_RECENT = 200;

/** Ends the request ID of a transfer's fee. */
const FEE = ":fee";

/** The most a search returns. */
const MAX_FOUND = 100;

const shared = {
  amount: v.number(),
  /** Only a new entry uses it. */
  counted: v.optional(v.array(v.id("accounts"))),
  date: v.string(),
  note: v.optional(v.string()),
};
export const labeledFields = v.object({
  ...shared,
  accountId: v.id("accounts"),
  categoryId: v.id("categories"),
  kind: v.union(v.literal("income"), v.literal("spending")),
  subcategoryId: v.optional(v.id("categories")),
});
const transferFields = v.object({
  ...shared,
  /** Spending on top of `amount`. 0 means none. Older apps leave it out. */
  fee: v.optional(v.number()),
  from: v.id("accounts"),
  kind: v.literal("transfer"),
  to: v.id("accounts"),
});
const entryFields = v.union(labeledFields, transferFields);

type Labeled = Extract<Doc<"transactions">, { categoryId: unknown }>;
interface Sum
  extends Pick<Labeled, "accountId" | "amount" | "categoryId" | "kind"> {}

/** What a month's spending and income add up to, for each category and account
 * together. Amounts are positive. Transfers and adjustments don't count. */
export const summary = query({
  args: { month: v.string() },
  handler: async (ctx, { month }) => {
    const rows = await inMonth(ctx, await requireUserId(ctx), month);
    const sums = new Map<string, Sum>();
    for (const row of rows) {
      if ("categoryId" in row) {
        const { accountId, categoryId, kind } = row;
        const amount = kind === "spending" ? 0 - row.amount : row.amount;
        const key = `${categoryId} ${accountId}`;
        const sum = sums.get(key);
        sums.set(key, {
          accountId,
          amount: amount + (sum?.amount ?? 0),
          categoryId,
          kind,
        });
      }
    }
    return [...sums.values()];
  },
});

/** Every transaction in a month, newest first. A transfer is two rows. */
export const list = query({
  args: { month: v.string() },
  handler: async (ctx, { month }) =>
    await inMonth(ctx, await requireUserId(ctx), month),
});

/** What the newest entries typed by hand were for, and the account each used. */
export const recent = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const rows = await ctx.db
      .query("transactions")
      .withIndex("by_user_date", (q) => q.eq("userId", userId))
      .order("desc")
      .take(MAX_RECENT);
    return rows.flatMap((row) =>
      "categoryId" in row &&
      !(row.recurring || row.loanId || row.requestId.endsWith(FEE))
        ? [
            {
              accountId: row.accountId,
              categoryId: row.categoryId,
              subcategoryId: row.subcategoryId,
            },
          ]
        : []
    );
  },
});

/** Every transaction, oldest first, for the export. A transfer is two rows. */
export const page = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const userId = await requireUserId(ctx);
    return await ctx.db
      .query("transactions")
      .withIndex("by_user_date", (q) => q.eq("userId", userId))
      .paginate(paginationOpts);
  },
});

/** The newest transactions in any month whose note, category, or account
 * matches. A transfer comes with both of its rows. */
export const search = query({
  args: { text: v.string() },
  handler: async (ctx, { text }) => {
    const userId = await requireUserId(ctx);
    const wanted = text.trim().toLowerCase();
    if (!wanted) {
      return [];
    }
    const matches = ({ name }: { name: string }) =>
      name.toLowerCase().includes(wanted);
    const [accounts, categories, noted] = await Promise.all([
      ctx.db
        .query("accounts")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("categories")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("transactions")
        .withSearchIndex("search_note", (q) =>
          q.search("note", wanted).eq("userId", userId)
        )
        .take(MAX_FOUND),
    ]);
    // Money set aside is a row on the goal only, so look there for its account.
    const holders = accounts.filter(
      (account) =>
        matches(account) &&
        (account.type === "cash" || account.type === "debit")
    );
    const goals = holders.length
      ? accounts.filter(({ type }) => type === "goal")
      : [];
    const named = await Promise.all([
      ...goals.map((goal) =>
        ctx.db
          .query("transactions")
          .withIndex("by_account_date", (q) => q.eq("accountId", goal._id))
          .order("desc")
          .filter((q) =>
            q.or(
              ...holders.map(({ _id }) => q.eq(q.field("otherAccountId"), _id))
            )
          )
          .take(MAX_FOUND)
      ),
      ...accounts.filter(matches).map(({ _id }) =>
        ctx.db
          .query("transactions")
          .withIndex("by_account_date", (q) => q.eq("accountId", _id))
          .order("desc")
          .take(MAX_FOUND)
      ),
      ...categories.filter(matches).map(({ _id, parentId }) => {
        const rows = ctx.db
          .query("transactions")
          .withIndex("by_category_date", (q) =>
            q.eq("categoryId", parentId ?? _id)
          )
          .order("desc");
        return (
          parentId
            ? rows.filter((q) => q.eq(q.field("subcategoryId"), _id))
            : rows
        ).take(MAX_FOUND);
      }),
    ]);
    const found = [noted, ...named].flat();
    const sides = await Promise.all(
      found.map((row) =>
        row.kind === "transfer" ? findSaved(ctx, userId, row.requestId) : [row]
      )
    );
    return [...new Map(sides.flat().map((row) => [row._id, row])).values()]
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b._creationTime - a._creationTime
      )
      .slice(0, MAX_FOUND);
  },
});

/** Saves an entry once, however often it's sent. */
export const save = mutation({
  args: { entry: entryFields, requestId: v.string() },
  handler: async (ctx, { entry, requestId }) => {
    const userId = await requireUserId(ctx);
    const isNew = await record(ctx, userId, requestId, entry);
    if (isNew && entry.kind === "transfer") {
      await saveFee(ctx, userId, requestId, entry, isNew);
    }
  },
});

/** One transaction, with a transfer's fee, or null once it's deleted. */
export const get = query({
  args: { id: v.id("transactions") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    const row = await ctx.db.get("transactions", id);
    if (row?.userId !== userId) {
      return null;
    }
    const [fee] =
      row.kind === "transfer"
        ? await findSaved(ctx, userId, row.requestId + FEE)
        : [];
    return { ...row, fee: fee && Math.abs(fee.amount) };
  },
});

/** Changes an entry's details, but not its kind. A field left out is cleared. */
export const update = mutation({
  args: { entry: entryFields, id: v.id("transactions") },
  handler: async (ctx, { entry, id }) => {
    const userId = await requireUserId(ctx);
    const row = await getEditable(ctx, userId, id);
    await edit(
      ctx,
      userId,
      id,
      // The form doesn't show which loan interest is for, so keep it.
      entry.kind !== "transfer" && "loanId" in row
        ? { ...entry, loanId: row.loanId }
        : entry
    );
    if (entry.kind === "transfer") {
      await saveFee(ctx, userId, row.requestId, entry);
    }
  },
});

/** Deletes an entry and undoes what it did to the balance. A transfer goes from
 * both accounts, and takes its fee or a loan payment's interest with it. */
export const remove = mutation({
  args: { id: v.id("transactions") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    const { requestId } = await getEditable(ctx, userId, id);
    await removeRows(ctx, userId, id);
    for (const part of [":interest", FEE]) {
      // biome-ignore lint/performance/noAwaitInLoops: one ledger write at a time.
      const [extra] = await findSaved(ctx, userId, requestId + part);
      if (extra) {
        await removeRows(ctx, userId, extra._id);
      }
    }
  },
});

// Makes a transfer's fee match it: spending on the account that sent it, saved
// under the transfer's own request ID. The transfer is already checked.
async function saveFee(
  ctx: MutationCtx,
  userId: string,
  requestId: string,
  { counted, date, fee, from, to }: Infer<typeof transferFields>,
  isNew = false
) {
  const [old] = await findSaved(ctx, userId, requestId + FEE);
  const was = Math.abs(old?.amount ?? 0);
  // An older app doesn't know about the fee, so it stays.
  const amount = fee ?? was;
  const source = await getOwned(ctx, userId, "accounts", from);
  if (amount === 0) {
    if (old) {
      await removeRows(ctx, userId, old._id);
    }
  } else {
    if (!canHaveFee(source, await getOwned(ctx, userId, "accounts", to))) {
      throw new ConvexError(
        "This transfer can't have a fee. Add it again without one"
      );
    }
    const spending = {
      accountId: from,
      amount,
      counted,
      date,
      kind: "spending",
    } as const;
    if (old && "categoryId" in old) {
      const { categoryId, note, subcategoryId } = old;
      await edit(ctx, userId, old._id, {
        ...spending,
        categoryId,
        note,
        subcategoryId,
      });
    } else {
      const categoryId = await feeCategory(ctx, userId);
      await record(ctx, userId, requestId + FEE, { ...spending, categoryId });
    }
  }
  // Editing only the note of an old transfer says nothing about today's fee.
  if (
    (isNew || amount !== was) &&
    fee !== undefined &&
    fee !== (source.lastFees?.[to] ?? 0)
  ) {
    await ctx.db.patch("accounts", from, {
      lastFees: { ...source.lastFees, [to]: fee },
    });
  }
}

async function inMonth(ctx: QueryCtx, userId: string, month: string) {
  if (!isDate(`${month}-01`)) {
    throw new ConvexError("Choose a valid month");
  }
  return await ctx.db
    .query("transactions")
    .withIndex("by_user_date", (q) =>
      q
        .eq("userId", userId)
        .gte("date", `${month}-01`)
        .lte("date", `${month}-31`)
    )
    .order("desc")
    .collect();
}

// An account's opening adjustment must stay, and correcting the balance again
// undoes any other.
async function getEditable(
  ctx: QueryCtx,
  userId: string,
  id: Id<"transactions">
) {
  const row = await getOwned(ctx, userId, "transactions", id);
  if (row.kind === "adjustment") {
    throw new ConvexError("Update the account's balance instead");
  }
  return row;
}
