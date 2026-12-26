import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { isDate } from "../shared/dates";
import { MAX_NOTE } from "../shared/entry";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./auth";
import { edit, record, remove as removeRows } from "./ledger";

const shared = {
  amount: v.number(),
  date: v.string(),
  note: v.optional(v.string()),
};
const entryFields = v.union(
  v.object({
    ...shared,
    accountId: v.id("accounts"),
    categoryId: v.id("categories"),
    kind: v.union(v.literal("income"), v.literal("spending")),
    subcategoryId: v.optional(v.id("categories")),
  }),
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
    const userId = await requireUserId(ctx);
    if (!isDate(`${month}-01`)) {
      throw new ConvexError("Choose a valid month");
    }
    const rows = await ctx.db
      .query("transactions")
      .withIndex("by_user_date", (q) =>
        q
          .eq("userId", userId)
          .gte("date", `${month}-01`)
          .lte("date", `${month}-31`)
      )
      .collect();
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
 * both accounts. */
export const remove = mutation({
  args: { id: v.id("transactions") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    await getEditable(ctx, userId, id);
    await removeRows(ctx, userId, id);
  },
});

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

function clean(entry: Infer<typeof entryFields>) {
  const note = entry.note?.trim() || undefined;
  if (note && note.length > MAX_NOTE) {
    throw new ConvexError(`Keep the note under ${MAX_NOTE} characters`);
  }
  return { ...entry, note };
}
