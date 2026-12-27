import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { isDate } from "../shared/dates";
import { MAX_NOTE } from "../shared/entry";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./auth";
import { edit, record, remove as removeRows } from "./ledger";

/** How far back the entry form looks for the accounts someone uses. */
const MAX_RECENT = 200;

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
const entryFields = v.union(
  labeledFields,
  v.object({
    ...shared,
    from: v.id("accounts"),
    kind: v.literal("transfer"),
    to: v.id("accounts"),
  })
);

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
      "categoryId" in row && !row.recurring && !row.loanId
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
    const named = await Promise.all([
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
        row.kind === "transfer"
          ? ctx.db
              .query("transactions")
              .withIndex("by_user_request", (q) =>
                q.eq("userId", userId).eq("requestId", row.requestId)
              )
              .collect()
          : [row]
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
    await record(ctx, userId, requestId, clean(entry));
  },
});

/** One transaction, or null once it's deleted. */
export const get = query({
  args: { id: v.id("transactions") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    const row = await ctx.db.get("transactions", id);
    return row?.userId === userId ? row : null;
  },
});

/** Changes an entry's details, but not its kind. A field left out is cleared. */
export const update = mutation({
  args: { entry: entryFields, id: v.id("transactions") },
  handler: async (ctx, { entry, id }) => {
    const userId = await requireUserId(ctx);
    const row = await getEditable(ctx, userId, id);
    const next = clean(entry);
    await edit(
      ctx,
      userId,
      id,
      // The form doesn't show which loan interest is for, so keep it.
      next.kind !== "transfer" && "loanId" in row
        ? { ...next, loanId: row.loanId }
        : next
    );
  },
});

/** Deletes an entry and undoes what it did to the balance. A transfer goes from
 * both accounts, and a loan payment takes its interest with it. */
export const remove = mutation({
  args: { id: v.id("transactions") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    const { requestId } = await getEditable(ctx, userId, id);
    await removeRows(ctx, userId, id);
    const interest = await ctx.db
      .query("transactions")
      .withIndex("by_user_request", (q) =>
        q.eq("userId", userId).eq("requestId", `${requestId}:interest`)
      )
      .first();
    if (interest) {
      await removeRows(ctx, userId, interest._id);
    }
  },
});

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

export function clean<E extends { note?: string }>(entry: E) {
  const note = entry.note?.trim() || undefined;
  if (note && note.length > MAX_NOTE) {
    throw new ConvexError(`Keep the note under ${MAX_NOTE} characters`);
  }
  return { ...entry, note };
}
