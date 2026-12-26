import { ConvexError } from "convex/values";
import type { Doc, Id, TableNames } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

// Owner key for every record: issuer + subject, never a client-supplied ID.
export async function requireUserId(ctx: Pick<QueryCtx, "auth">) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new ConvexError("Authentication required");
  }
  return identity.tokenIdentifier;
}

/** The record, or an error when it's missing or someone else's. */
export async function getOwned<T extends TableNames>(
  ctx: Pick<QueryCtx, "db">,
  userId: string,
  table: T,
  id: Id<T>
): Promise<Doc<T>> {
  const doc = await ctx.db.get(table, id);
  if (!doc || doc.userId !== userId) {
    throw new ConvexError("Not found");
  }
  return doc;
}
