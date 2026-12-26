import { ConvexError, v } from "convex/values";
import { budgetState } from "../shared/budgets";
import { isDate } from "../shared/dates";
import { goalState, openGoals } from "../shared/goals";
import type { Todo } from "../shared/todo";
import type { Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { listAccounts, listRecurring } from "./accounts";
import { requireUserId } from "./auth";
import { listBudgets } from "./budgets";

type Accounts = Awaited<ReturnType<typeof listAccounts>>;
type Row = Todo<Id<"accounts">, Id<"budgets">>;

/** Everything that waits for the person, soonest first. Worked out each time,
 * so a row leaves when its cause does. The client sends today, so it turns over
 * at midnight. */
export const list = query({
  args: { today: v.string() },
  handler: async (ctx, { today: day }) => {
    const userId = await requireUserId(ctx);
    if (!isDate(day)) {
      throw new ConvexError("Choose a valid date");
    }
    const recurring = await listRecurring(ctx, userId);
    const accounts = await listAccounts(ctx, userId, recurring, day);
    // Each kind of row is one function here.
    const rows = [
      ...cards(accounts),
      ...budgets(await listBudgets(ctx, userId, day)),
      ...goals(accounts, day),
    ];
    return rows.sort((a, b) => a.date.localeCompare(b.date));
  },
});

/** Cards with a statement left to pay, from the day it closes. */
const cards = (accounts: Accounts): Row[] =>
  accounts.flatMap(({ _id: accountId, archived, card, name }) =>
    card && card.full > 0 && !archived
      ? [
          {
            accountId,
            ask: card.ask,
            date: card.dueOn,
            full: card.full,
            key: accountId,
            minimum: card.minimum,
            name,
            type: "card",
          },
        ]
      : []
  );

/** Budgets that are over or almost used up, until their period ends. */
const budgets = (all: Awaited<ReturnType<typeof listBudgets>>): Row[] =>
  all.flatMap((budget) => {
    const { near, over } = budgetState(budget);
    const { _id: budgetId, amount, color, icon, name, spent, to } = budget;
    return near || over
      ? [
          {
            amount,
            budgetId,
            color,
            date: to,
            icon,
            key: budgetId,
            name,
            spent,
            type: "budget",
          },
        ]
      : [];
  });

/** Goals that are behind, until they catch up or their plan changes. */
const goals = (accounts: Accounts, day: string): Row[] =>
  openGoals(accounts).flatMap((goal) => {
    const { behind } = goalState(goal, day);
    const { _id: accountId, name } = goal;
    return behind
      ? [
          {
            accountId,
            date: behind.since,
            key: accountId,
            name,
            short: behind.short,
            type: "goal",
          },
        ]
      : [];
  });
