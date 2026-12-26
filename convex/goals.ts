import { ConvexError, v } from "convex/values";
import { isDate, today } from "../shared/dates";
import { openGoals } from "../shared/goals";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { mutation } from "./_generated/server";
import { getOwned, requireUserId } from "./auth";
import { cleanName } from "./names";

// A goal is an account, so accounts.ts lists, shows, and archives it. Money goes
// in and out as transfers.

const fields = {
  endDate: v.optional(v.string()),
  name: v.string(),
  target: v.number(),
};

type Fields = Pick<
  Extract<Doc<"accounts">, { type: "goal" }>,
  "endDate" | "name" | "target"
>;

/** Adds an empty goal. Open goals have different names, so a double tap can't
 * add two. */
export const create = mutation({
  args: fields,
  handler: async (ctx, args): Promise<Id<"accounts">> => {
    const userId = await requireUserId(ctx);
    const goal = { ...args, name: cleanName(args.name) };
    const existing = await findGoal(ctx, userId, goal.name);
    if (existing) {
      if (
        existing.target === goal.target &&
        existing.endDate === goal.endDate
      ) {
        return existing._id;
      }
      throw new ConvexError(`${existing.name} already exists`);
    }
    check(goal);
    return await ctx.db.insert("accounts", {
      ...goal,
      archived: false,
      balance: 0,
      plan: { date: today(), saved: 0 },
      type: "goal",
      userId,
    });
  },
});

/** Changes a goal. A new target or end date starts its pace again from today. */
export const update = mutation({
  args: { ...fields, id: v.id("accounts") },
  handler: async (ctx, { endDate, id, target, ...args }) => {
    const userId = await requireUserId(ctx);
    const goal = await getOwned(ctx, userId, "accounts", id);
    if (goal.type !== "goal") {
      throw new ConvexError("Choose a goal");
    }
    const name = cleanName(args.name);
    await checkGoalName(ctx, userId, name, id);
    if (target === goal.target && endDate === goal.endDate) {
      await ctx.db.patch("accounts", id, { name });
      return;
    }
    check({ endDate, name, target }, goal.endDate);
    await ctx.db.patch("accounts", id, {
      endDate,
      name,
      plan: { date: today(), saved: goal.balance },
      target,
    });
  },
});

/** Stops two open goals from sharing a name. */
export async function checkGoalName(
  ctx: MutationCtx,
  userId: string,
  name: string,
  id?: Id<"accounts">
) {
  const taken = await findGoal(ctx, userId, name.trim(), id);
  if (taken) {
    throw new ConvexError(`${taken.name} already exists`);
  }
}

async function findGoal(
  ctx: MutationCtx,
  userId: string,
  name: string,
  except?: Id<"accounts">
) {
  const accounts = await ctx.db
    .query("accounts")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  return openGoals(accounts).find(
    (goal) =>
      goal._id !== except && goal.name.toLowerCase() === name.toLowerCase()
  );
}

function check({ endDate, target }: Fields, before?: string) {
  if (!(Number.isSafeInteger(target) && target > 0)) {
    throw new ConvexError("Enter a target above ₱0");
  }
  if (
    endDate !== undefined &&
    endDate !== before &&
    !(isDate(endDate) && endDate >= today())
  ) {
    throw new ConvexError("Choose today or a later date");
  }
}
