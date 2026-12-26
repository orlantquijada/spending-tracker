import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { MAX_NOTE } from "../shared/entry";
import type { Id } from "./_generated/dataModel";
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
