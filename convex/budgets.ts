import { ConvexError, v } from "convex/values";
import { isEvery } from "../shared/budgets";
import type { Every } from "../shared/dates";
import { isDate, periodOf } from "../shared/dates";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./auth";

const fields = {
  amount: v.number(),
  every: v.object({
    count: v.number(),
    unit: v.union(v.literal("day"), v.literal("week"), v.literal("month")),
  }),
  // Periods count from here, both ways.
  startDate: v.string(),
};

/** Every budget, oldest first, with what's spent in its period. The client
 * sends today, so periods turn over at midnight. */
export const list = query({
  args: { today: v.string() },
  handler: async (ctx, { today }) =>
    await listBudgets(ctx, await requireUserId(ctx), today),
});

/** Someone's budgets, with what's spent in the period a day is in. Budgets in
 * one category share a read, so many of them can't pass Convex's limits. */
export async function listBudgets(ctx: QueryCtx, userId: string, day: string) {
  const budgets = await Promise.all(
    (await all(ctx, userId)).map((budget) => inPeriod(ctx, userId, budget, day))
  );
  const tops = [...new Set(budgets.map(({ topId }) => topId))];
  const rows = await Promise.all(
    tops.map(async (topId) => {
      const starts = budgets.flatMap((budget) =>
        budget.topId === topId ? [budget.from] : []
      );
      // The longest period starts first. None can end before today.
      const [from] = starts.sort();
      return await readRows(ctx, topId, from);
    })
  );
  return budgets.map((budget) => ({
    ...budget,
    spent: spentOf(rowsOf(budget, rows[tops.indexOf(budget.topId)])),
  }));
}

/** One budget in the period a day is in, with its transactions, newest first.
 * Null once it's deleted. */
export const get = query({
  args: { day: v.string(), id: v.id("budgets") },
  handler: async (ctx, { day, id }) => {
    const userId = await requireUserId(ctx);
    const found = await ctx.db.get("budgets", id);
    if (found?.userId !== userId) {
      return null;
    }
    const budget = await inPeriod(ctx, userId, found, day);
    const rows = rowsOf(
      budget,
      await readRows(ctx, budget.topId, budget.from, budget.to)
    );
    return { ...budget, rows, spent: spentOf(rows) };
  },
});

/** Adds a budget. A category has one, so a double tap can't add two. */
export const create = mutation({
  args: { ...fields, categoryId: v.id("categories") },
  handler: async (ctx, budget): Promise<Id<"budgets">> => {
    const userId = await requireUserId(ctx);
    const category = await getOwned(
      ctx,
      userId,
      "categories",
      budget.categoryId
    );
    if (category.kind !== "spending" || category.archived) {
      throw new ConvexError("Choose a spending category");
    }
    check(budget);
    const existing = (await all(ctx, userId)).find(
      ({ categoryId }) => categoryId === budget.categoryId
    );
    if (existing) {
      if (isSame(existing, budget)) {
        return existing._id;
      }
      throw new ConvexError(`${category.name} already has a budget`);
    }
    return await ctx.db.insert("budgets", { ...budget, userId });
  },
});

/** Changes the amount and period. The category never changes. */
export const update = mutation({
  args: { ...fields, id: v.id("budgets") },
  handler: async (ctx, { id, ...budget }) => {
    await getOwned(ctx, await requireUserId(ctx), "budgets", id);
    check(budget);
    await ctx.db.patch("budgets", id, budget);
  },
});

/** Deletes a budget. Its transactions stay. */
export const remove = mutation({
  args: { id: v.id("budgets") },
  handler: async (ctx, { id }) => {
    await getOwned(ctx, await requireUserId(ctx), "budgets", id);
    await ctx.db.delete("budgets", id);
  },
});

const all = (ctx: QueryCtx, userId: string) =>
  ctx.db
    .query("budgets")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

type Rule = Pick<Doc<"budgets">, "amount" | "every" | "startDate">;

const isSame = (a: Rule, b: Rule) =>
  a.amount === b.amount &&
  a.startDate === b.startDate &&
  a.every.count === b.every.count &&
  a.every.unit === b.every.unit;

/** A budget with its category's look, and its period on a day. */
async function inPeriod(
  ctx: QueryCtx,
  userId: string,
  budget: Doc<"budgets">,
  day: string
) {
  if (!isDate(day)) {
    throw new ConvexError("Choose a valid date");
  }
  const own = await getOwned(ctx, userId, "categories", budget.categoryId);
  const top = own.parentId
    ? await getOwned(ctx, userId, "categories", own.parentId)
    : own;
  return {
    ...budget,
    ...periodOf(budget.startDate, budget.every, day),
    color: top.color,
    icon: top.icon,
    name: own === top ? own.name : `${top.name}: ${own.name}`,
    parentId: own.parentId,
    topId: top._id,
  };
}

/** A top-level category's transactions, newest first. Check its owner first. */
const readRows = (
  ctx: QueryCtx,
  topId: Id<"categories">,
  from: string,
  to = "9999-12-31"
) =>
  ctx.db
    .query("transactions")
    .withIndex("by_category_date", (q) =>
      q.eq("categoryId", topId).gte("date", from).lte("date", to)
    )
    .order("desc")
    .collect();

// Transactions store the top-level category, so a sub-category's budget keeps
// its own from its parent's.
const rowsOf = (
  { categoryId, from, parentId, to }: Awaited<ReturnType<typeof inPeriod>>,
  rows: Doc<"transactions">[]
) =>
  rows.filter(
    (row) =>
      row.date >= from &&
      row.date <= to &&
      (!parentId ||
        ("subcategoryId" in row && row.subcategoryId === categoryId))
  );

const spentOf = (rows: Doc<"transactions">[]) =>
  rows.reduce((sum, { amount }) => sum - amount, 0);

function check({
  amount,
  every,
  startDate,
}: {
  amount: number;
  every: Every;
  startDate: string;
}) {
  if (!(Number.isSafeInteger(amount) && amount > 0)) {
    throw new ConvexError("Enter an amount above ₱0");
  }
  if (!isEvery(every)) {
    throw new ConvexError("Choose a period of up to a year");
  }
  if (!isDate(startDate)) {
    throw new ConvexError("Choose a valid date");
  }
}
