import { ConvexError } from "convex/values";
import type { QueryCtx } from "./_generated/server";

// Owner key for every record: issuer + subject, never a client-supplied ID.
export async function requireUserId(ctx: Pick<QueryCtx, "auth">) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new ConvexError("Authentication required");
  }
  return identity.tokenIdentifier;
}
