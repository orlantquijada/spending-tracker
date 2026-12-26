import { ConvexError, v } from "convex/values";
import { COLOR_COUNT, ICONS, MAX_NAME, STARTERS } from "../shared/categories";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./auth";

const look = { color: v.number(), icon: v.optional(v.string()) };

const all = (ctx: QueryCtx, userId: string) =>
  ctx.db
    .query("categories")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

/** Every category and sub-category, oldest first. Includes archived ones,
 * because old transactions still show them. */
export const list = query({
  args: {},
  handler: async (ctx) => await all(ctx, await requireUserId(ctx)),
});

/** Gives a new person the starter list. Does nothing once they have any. */
export const ensureStarter = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    if ((await all(ctx, userId)).length > 0) {
      return;
    }
    for (const { subs = [], ...starter } of STARTERS) {
      const fields = { ...starter, archived: false, userId };
      // biome-ignore lint/performance/noAwaitInLoops: keeps the list's order.
      const parentId = await ctx.db.insert("categories", fields);
      for (const name of subs) {
        // biome-ignore lint/performance/noAwaitInLoops: same.
        await ctx.db.insert("categories", { ...fields, name, parentId });
      }
    }
  },
});

/** Adds a category, or a sub-category when it has a parent. Adding an archived
 * name again restores it. */
export const create = mutation({
  args: {
    ...look,
    kind: v.union(v.literal("spending"), v.literal("income")),
    name: v.string(),
    parentId: v.optional(v.id("categories")),
  },
  handler: async (ctx, args): Promise<Id<"categories">> => {
    const userId = await requireUserId(ctx);
    if (args.parentId) {
      const parent = await getOwned(ctx, userId, "categories", args.parentId);
      if (parent.parentId || parent.kind !== args.kind) {
        throw new ConvexError("Choose a top-level category");
      }
    }
    checkLook(args);
    const { existing, name } = await checkName(ctx, userId, args);
    const fields = { ...args, archived: false, name };
    if (existing) {
      if (!existing.archived) {
        throw new ConvexError(`${existing.name} already exists`);
      }
      await ctx.db.patch("categories", existing._id, fields);
      return existing._id;
    }
    return await ctx.db.insert("categories", { ...fields, userId });
  },
});

/** Changes the name, color, and icon. The kind and parent never change. */
export const update = mutation({
  args: { ...look, id: v.id("categories"), name: v.string() },
  handler: async (ctx, { id, ...args }) => {
    const userId = await requireUserId(ctx);
    const category = await getOwned(ctx, userId, "categories", id);
    checkLook(args);
    const { existing, name } = await checkName(ctx, userId, {
      ...category,
      name: args.name,
    });
    if (existing && existing._id !== id) {
      throw new ConvexError(
        existing.archived
          ? `${existing.name} is archived. Restore it instead`
          : `${existing.name} already exists`
      );
    }
    await ctx.db.patch("categories", id, {
      color: args.color,
      icon: args.icon,
      name,
    });
  },
});

/** Hides a category from entry, or brings it back. */
export const setArchived = mutation({
  args: { archived: v.boolean(), id: v.id("categories") },
  handler: async (ctx, { archived, id }) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, userId, "categories", id);
    await ctx.db.patch("categories", id, { archived });
  },
});

function checkLook({ color, icon }: { color: number; icon?: string }) {
  if (!(Number.isInteger(color) && color >= 0 && color < COLOR_COUNT)) {
    throw new ConvexError("Choose a color from the list");
  }
  if (icon !== undefined && !ICONS.some((name) => name === icon)) {
    throw new ConvexError("Choose an icon from the list");
  }
}

// A name is unique among categories with the same kind and parent, ignoring
// case, so a double tap can't add two.
async function checkName(
  ctx: MutationCtx,
  userId: string,
  {
    kind,
    parentId,
    name,
  }: Pick<Doc<"categories">, "kind" | "name" | "parentId">
) {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > MAX_NAME) {
    throw new ConvexError(`Enter a name of up to ${MAX_NAME} characters`);
  }
  const existing = (await all(ctx, userId)).find(
    (other) =>
      other.kind === kind &&
      other.parentId === parentId &&
      other.name.toLowerCase() === trimmed.toLowerCase()
  );
  return { existing, name: trimmed };
}
