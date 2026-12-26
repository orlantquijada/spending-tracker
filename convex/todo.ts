import { ConvexError, v } from "convex/values";
import { budgetState } from "../shared/budgets";
import { isDate, nextRepeat } from "../shared/dates";
import { nextLoanDue } from "../shared/due";
import { goalState, openGoals } from "../shared/goals";
import { dueAmount, isActive, upcoming } from "../shared/recurring";
import type { Todo } from "../shared/todo";
import type { Doc, Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { listAccounts, listRecurring } from "./accounts";
import { requireUserId } from "./auth";
import { listBudgets } from "./budgets";

type Accounts = Awaited<ReturnType<typeof listAccounts>>;
type Categories = Map<Id<"categories">, Doc<"categories">>;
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
    const categories = new Map(
      (
        await ctx.db
          .query("categories")
          .withIndex("by_user", (q) => q.eq("userId", userId))
          .collect()
      ).map((category) => [category._id, category])
    );
    const until = nextRepeat(day, { count: 7, unit: "day" }, day);
    // Each kind of row is one function here. On the same day, a warning comes
    // before the bills it is about.
    const rows = [
      ...low(accounts, recurring, categories, { day, until }),
      ...cards(accounts),
      ...bills(recurring, categories, until),
      ...loans(accounts, { day, until }),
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

/** Bills that are overdue or due within the week, until they're paid or skipped.
 * One that missed several dates shows the oldest. */
const bills = (
  recurring: Doc<"recurring">[],
  categories: Categories,
  until: string
): Row[] =>
  recurring.flatMap((item) => {
    const { _id: recurringId, auto, categoryId, name, nextDate } = item;
    if (auto || !(isActive(item) && nextDate && nextDate <= until)) {
      return [];
    }
    const { color = 0, icon } = categories.get(categoryId) ?? {};
    return [
      {
        amount: dueAmount(item),
        color,
        date: nextDate,
        icon,
        key: recurringId,
        name,
        recurringId,
        type: "bill",
      },
    ];
  });

/** Loans with a payment that's late or due within the week, both ways. */
const loans = (
  accounts: Accounts,
  { day, until }: { day: string; until: string }
): Row[] =>
  accounts.flatMap((loan) => {
    if (loan.type !== "loan") {
      return [];
    }
    const { _id: accountId, balance, direction, name, schedule } = loan;
    const due = nextLoanDue(Math.abs(balance), schedule, day);
    return due && due.date <= until
      ? [
          {
            ...due,
            accountId,
            accountType: loan.type,
            key: accountId,
            lent: direction === "lent",
            name,
            type: "loan",
          },
        ]
      : [];
  });

/** Bank and cash accounts that this week's bills and automatic items would take
 * below zero. */
const low = (
  accounts: Accounts,
  recurring: Doc<"recurring">[],
  categories: Categories,
  days: { day: string; until: string }
): Row[] =>
  accounts.flatMap(({ _id: accountId, archived, balance, name, type }) => {
    if (archived || !(type === "cash" || type === "debit")) {
      return [];
    }
    const own = recurring.filter((item) => item.accountId === accountId);
    const found = shortfall(balance, changes(own, categories, days));
    return found
      ? [
          {
            ...found,
            accountId,
            accountType: type,
            key: accountId,
            name,
            type: "low",
          },
        ]
      : [];
  });

/** What each day will add to an account, soonest first, and whether anything is
 * due that day. Automatic income counts
 * from its date. Income that asks first doesn't, because it may not come. */
function changes(
  items: Doc<"recurring">[],
  categories: Categories,
  { day, until }: { day: string; until: string }
) {
  const days = new Map<string, { change: number; due: boolean }>();
  for (const item of items) {
    const income = categories.get(item.categoryId)?.kind === "income";
    if (item.auto || !income) {
      for (const { amount, date } of upcoming(item, until)) {
        // An overdue one is still to be paid.
        const on = date < day ? day : date;
        const { change, due } = days.get(on) ?? { change: 0, due: false };
        days.set(on, {
          change: change + (income ? amount : 0 - amount),
          due: due || !income,
        });
      }
    }
  }
  return [...days].sort(([a], [b]) => a.localeCompare(b));
}

/** The most an account will lack, and the first day a payment doesn't fit. */
function shortfall(balance: number, days: ReturnType<typeof changes>) {
  let date: string | undefined;
  let left = balance;
  let short = 0;
  for (const [day, { change, due }] of days) {
    left += change;
    if (due && left + short < 0) {
      short = 0 - left;
      date ??= day;
    }
  }
  return date && { date, short };
}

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
            accountType: "goal",
            date: behind.since,
            key: accountId,
            name,
            short: behind.short,
            type: "goal",
          },
        ]
      : [];
  });
