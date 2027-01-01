import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import type { CardDetails } from "../shared/accounts";
import { defaultColor, isEveryday } from "../shared/accounts";
import { isDate, today } from "../shared/dates";
import { availableCredit, lastStatement, statementDue } from "../shared/due";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./auth";
import { checkGoalName } from "./goals";
import {
  accountsOf,
  adjust as adjustBalance,
  findSaved,
  goalMoney,
  removeAccount,
} from "./ledger";
import { checkColor, cleanName } from "./names";

type Card = Extract<Doc<"accounts">, { type: "credit" }>;

const cardFields = {
  dueDay: v.number(),
  limit: v.number(),
  statementDay: v.number(),
};

/** Every account, oldest first, with what each card needs. Includes archived
 * ones, because old transactions still show them. The client sends today, so
 * due dates turn over at midnight. */
export const list = query({
  args: { today: v.string() },
  handler: async (ctx, { today: day }) => {
    const userId = await requireUserId(ctx);
    return await listAccounts(
      ctx,
      userId,
      await listRecurring(ctx, userId),
      day
    );
  },
});

export const listRecurring = (ctx: QueryCtx, userId: string) =>
  ctx.db
    .query("recurring")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

/** Someone's accounts, with what each card and loan needs. */
export async function listAccounts(
  ctx: QueryCtx,
  userId: string,
  recurring: Doc<"recurring">[],
  day: string
) {
  if (!isDate(day)) {
    throw new ConvexError("Choose a valid date");
  }
  const accounts = await accountsOf(ctx, userId);
  const goals = await goalMoney(ctx, accounts);
  const everyday = accounts.filter(isEveryday);
  return await Promise.all(
    accounts.map(async (account) => {
      const start =
        account.type === "loan"
          ? await ctx.db
              .query("transactions")
              .withIndex("by_account_date", (q) =>
                q.eq("accountId", account._id)
              )
              .first()
          : undefined;
      const corrections = () =>
        ctx.db
          .query("transactions")
          .withIndex("by_account_kind_date", (q) =>
            q.eq("accountId", account._id).eq("kind", "adjustment")
          );
      const opening = await corrections().first();
      const latest = await corrections().order("desc").first();
      return {
        ...account,
        card:
          account.type === "credit"
            ? await cardDetails(ctx, account, recurring, opening, day)
            : undefined,
        color: isEveryday(account)
          ? (account.color ?? defaultColor(everyday.indexOf(account)))
          : undefined,
        /** When someone last typed its balance. */
        correctedOn: latest?.date,
        /** Where a goal's money is, the most first. */
        held: [...(goals.get(account._id) ?? [])]
          .map(([accountId, amount]) => ({ accountId, amount }))
          .filter(({ amount }) => amount > 0)
          .sort((a, b) => b.amount - a.amount),
        openingId: opening?._id,
        /** How much of its balance is for goals. */
        setAside: setAsideIn(goals, account._id),
        /** A loan's first transfer, and the account it used. */
        start:
          start?.kind === "transfer"
            ? {
                _id: start._id,
                accountId: start.otherAccountId,
                amount: Math.abs(start.amount),
                date: start.date,
              }
            : undefined,
      };
    })
  );
}

const setAsideIn = (
  goals: Awaited<ReturnType<typeof goalMoney>>,
  id: Id<"accounts">
) => [...goals.values()].reduce((sum, held) => sum + (held.get(id) ?? 0), 0);

/** An account's transactions, newest first. */
export const history = query({
  args: { id: v.id("accounts"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { id, paginationOpts }) => {
    await getOwned(ctx, await requireUserId(ctx), "accounts", id);
    return await ctx.db
      .query("transactions")
      .withIndex("by_account_date", (q) => q.eq("accountId", id))
      .order("desc")
      .paginate(paginationOpts);
  },
});

const newAccount = { balance: v.number(), name: v.string() };

/** Adds an account with its real balance. A retry finds the first one. */
export const create = mutation({
  args: {
    account: v.union(
      v.object({
        ...newAccount,
        type: v.union(v.literal("cash"), v.literal("debit")),
      }),
      v.object({ ...newAccount, ...cardFields, type: v.literal("credit") })
    ),
    requestId: v.string(),
  },
  handler: async (ctx, { account, requestId }): Promise<Id<"accounts">> => {
    const userId = await requireUserId(ctx);
    const [saved] = await findSaved(ctx, userId, requestId);
    if (saved) {
      return saved.accountId;
    }
    if (account.type === "credit") {
      checkCard(account);
    }
    const id = await ctx.db.insert("accounts", {
      ...account,
      archived: false,
      // The opening adjustment sets it.
      balance: 0,
      name: cleanName(account.name),
      userId,
    });
    await adjustBalance(ctx, userId, requestId, id, account.balance);
    return id;
  },
});

/** Changes the name, the color, and a card's limit and days. The type never changes. */
export const update = mutation({
  args: {
    card: v.optional(v.object(cardFields)),
    color: v.optional(v.number()),
    id: v.id("accounts"),
    name: v.string(),
  },
  handler: async (ctx, { card, color, id, name }) => {
    const userId = await requireUserId(ctx);
    const account = await getOwned(ctx, userId, "accounts", id);
    if ((account.type === "credit") !== (card !== undefined)) {
      throw new ConvexError("Only cards have a limit and statement days");
    }
    if (card) {
      checkCard(card);
    }
    if (color !== undefined) {
      checkColor(color);
    }
    if (account.type === "goal") {
      await checkGoalName(ctx, userId, name, id);
    }
    const next = cleanName(name);
    await ctx.db.patch("accounts", id, {
      ...card,
      ...(color !== undefined && { color }),
      name: next,
      // A loan goes by its person's name.
      ...(account.type === "loan" && { person: next }),
    });
  },
});

/** Corrects an account to its real balance. Negative when you owe. */
export const adjust = mutation({
  args: {
    balance: v.number(),
    id: v.id("accounts"),
    note: v.optional(v.string()),
    requestId: v.string(),
  },
  handler: async (ctx, { balance, id, note, requestId }) => {
    const userId = await requireUserId(ctx);
    await adjustBalance(ctx, userId, requestId, id, balance, note);
  },
});

/** Saves the bank's figures for the last statement. Leaving both out goes back
 * to the estimate. */
export const setStatement = mutation({
  args: {
    balance: v.optional(v.number()),
    closedOn: v.string(),
    id: v.id("accounts"),
    minimum: v.optional(v.number()),
  },
  handler: async (ctx, { balance, closedOn, id, minimum }) => {
    const userId = await requireUserId(ctx);
    const account = await getOwned(ctx, userId, "accounts", id);
    if (account.type !== "credit") {
      throw new ConvexError("Only cards have statements");
    }
    // Someone may have had the form open while a newer one closed.
    if (closedOn !== lastStatement(account, today()).closedOn) {
      throw new ConvexError("A newer statement has closed. Enter that one");
    }
    for (const amount of [balance, minimum]) {
      if (amount !== undefined && !isWhole(amount)) {
        throw new ConvexError("Enter a valid amount");
      }
    }
    if ((minimum ?? 0) > (balance ?? Number.POSITIVE_INFINITY)) {
      throw new ConvexError("The minimum can't be more than the balance");
    }
    await ctx.db.patch("accounts", id, {
      statement:
        balance === undefined && minimum === undefined
          ? undefined
          : { balance, closedOn, minimum },
    });
  },
});

/** Hides an account, or brings it back. Only an empty one that nothing posts to
 * can be hidden, so no money goes missing. */
export const setArchived = mutation({
  args: { archived: v.boolean(), id: v.id("accounts") },
  handler: async (ctx, { archived, id }) => {
    const userId = await requireUserId(ctx);
    const account = await getOwned(ctx, userId, "accounts", id);
    if (archived) {
      if (account.type === "loan") {
        throw new ConvexError("A loan leaves the list once it's paid back");
      }
      if (account.balance !== 0) {
        throw new ConvexError("Bring the balance to ₱0 first");
      }
      const goals = await goalMoney(ctx, await accountsOf(ctx, userId));
      if (setAsideIn(goals, id) > 0) {
        throw new ConvexError("Take its money out of your goals first");
      }
      await stopFinished(ctx, userId, id);
    } else if (account.type === "goal") {
      await checkGoalName(ctx, userId, account.name, id);
    }
    await ctx.db.patch("accounts", id, { archived });
  },
});

/** Deletes an account added by mistake. One that anything uses stays, because
 * old transactions still show it. */
export const remove = mutation({
  args: { id: v.id("accounts") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    await removeAccount(ctx, userId, id);
    const items = await listRecurring(ctx, userId);
    if (items.some(({ accountId }) => accountId === id)) {
      throw new ConvexError("Delete the recurring items that use it first");
    }
  },
});

async function cardDetails(
  ctx: QueryCtx,
  card: Card,
  recurring: Doc<"recurring">[],
  opening: Doc<"transactions"> | null,
  day: string
): Promise<CardDetails> {
  const { closedOn, dueOn } = lastStatement(card, day);
  const since = await ctx.db
    .query("transactions")
    .withIndex("by_account_date", (q) =>
      q.eq("accountId", card._id).gt("date", closedOn)
    )
    .collect();
  const bank: Partial<NonNullable<Card["statement"]>> =
    card.statement?.closedOn === closedOn ? card.statement : {};
  const { full, minimum } = statementDue(card.balance, since, bank);
  return {
    ask:
      full > 0 &&
      bank.balance === undefined &&
      opening !== null &&
      opening.date > closedOn,
    available: availableCredit(
      card,
      recurring.filter(({ accountId }) => accountId === card._id)
    ),
    closedOn,
    dueOn,
    full,
    minimum,
  };
}

// A finished installment keeps its next date, so fixing a typo can revive it.
// An archived account can't take that payment, so it stops for good.
async function stopFinished(
  ctx: MutationCtx,
  userId: string,
  id: Id<"accounts">
) {
  const items = await listRecurring(ctx, userId);
  const running = items.filter(
    (item) => item.accountId === id && item.nextDate
  );
  if (running.some(({ installment }) => installment?.unbilled !== 0)) {
    throw new ConvexError("Stop its recurring items first");
  }
  await Promise.all(
    running.map(({ _id }) =>
      ctx.db.patch("recurring", _id, { nextDate: undefined })
    )
  );
}

const isWhole = (amount: number) => Number.isSafeInteger(amount) && amount >= 0;

function checkCard({
  dueDay,
  limit,
  statementDay,
}: Pick<Card, "dueDay" | "limit" | "statementDay">) {
  if (!isWhole(limit)) {
    throw new ConvexError("Enter a valid credit limit");
  }
  for (const day of [dueDay, statementDay]) {
    if (!(Number.isInteger(day) && day >= 1 && day <= 31)) {
      throw new ConvexError("Choose a day from 1 to 31");
    }
  }
}
