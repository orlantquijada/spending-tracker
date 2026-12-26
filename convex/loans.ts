import { ConvexError, v } from "convex/values";
import { MAX_PAYMENTS } from "../shared/recurring";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./auth";
import type { Entry } from "./ledger";
import { edit, record } from "./ledger";
import { cleanName } from "./names";
import { clean } from "./transactions";

// A loan is an account, so accounts.ts lists it. It starts with one transfer,
// and each payment is another. The ledger checks they stay within the loan.

const fields = {
  /** Where the money came from, or went to. */
  accountId: v.id("accounts"),
  amount: v.number(),
  date: v.string(),
  note: v.optional(v.string()),
  person: v.string(),
  schedule: v.array(v.object({ amount: v.number(), date: v.string() })),
};
const direction = v.union(v.literal("lent"), v.literal("borrowed"));

interface Fields {
  accountId: Id<"accounts">;
  amount: number;
  date: string;
  note?: string;
  person: string;
  schedule: { amount: number; date: string }[];
}

/** Lends or borrows money. A retry finds the first loan. */
export const create = mutation({
  args: { ...fields, direction, requestId: v.string() },
  handler: async (
    ctx,
    { direction: way, requestId, ...loan }
  ): Promise<Id<"accounts">> => {
    const userId = await requireUserId(ctx);
    const saved = (await findSaved(ctx, userId, requestId)).find(
      ({ amount }) => amount > 0 === (way === "lent")
    );
    if (saved) {
      return saved.accountId;
    }
    const id = await ctx.db.insert("accounts", {
      ...details(loan),
      archived: false,
      // The first transfer sets it.
      balance: 0,
      direction: way,
      type: "loan",
      userId,
    });
    const entry = await toTransfer(ctx, userId, way === "lent", id, loan);
    await record(ctx, userId, requestId, entry);
    return id;
  },
});

/** Changes a loan and its first transfer, but not its direction. */
export const update = mutation({
  args: { ...fields, id: v.id("accounts") },
  handler: async (ctx, { id, ...loan }) => {
    const userId = await requireUserId(ctx);
    const { direction: way } = await getLoan(ctx, userId, id);
    // The ledger checks that the new schedule adds up to the new amount.
    await ctx.db.patch("accounts", id, details(loan));
    const first = await ctx.db
      .query("transactions")
      .withIndex("by_account_date", (q) => q.eq("accountId", id))
      .first();
    if (!first) {
      throw new ConvexError("This loan has no transfer");
    }
    const entry = await toTransfer(ctx, userId, way === "lent", id, loan);
    await edit(ctx, userId, first._id, entry);
  },
});

/** Records a payment once. `interest` is the part of `amount` on top of the
 * loan, which is income when you lent, and spending when you borrowed. */
export const pay = mutation({
  args: {
    accountId: v.id("accounts"),
    amount: v.number(),
    categoryId: v.optional(v.id("categories")),
    date: v.string(),
    id: v.id("accounts"),
    interest: v.number(),
    note: v.optional(v.string()),
    requestId: v.string(),
  },
  handler: async (ctx, { categoryId, id, interest, requestId, ...args }) => {
    const userId = await requireUserId(ctx);
    const payment = clean(args);
    const lent = (await getLoan(ctx, userId, id)).direction === "lent";
    const interestId = `${requestId}:interest`;
    // Either part means the whole payment was saved.
    const saved = await Promise.all(
      [requestId, interestId].map((each) => findSaved(ctx, userId, each))
    );
    if (saved.flat().length > 0) {
      return;
    }
    if (
      !Number.isSafeInteger(interest) ||
      interest < 0 ||
      interest > payment.amount
    ) {
      throw new ConvexError("Interest can't be more than the payment");
    }
    // Only interest leaves the loan as it was.
    if (interest === 0 || payment.amount > interest) {
      await record(
        ctx,
        userId,
        requestId,
        await toTransfer(ctx, userId, !lent, id, {
          ...payment,
          amount: payment.amount - interest,
        })
      );
    }
    if (interest > 0) {
      if (!categoryId) {
        throw new ConvexError("Choose a category for the interest");
      }
      await record(ctx, userId, interestId, {
        ...payment,
        amount: interest,
        categoryId,
        kind: lent ? "income" : "spending",
        loanId: id,
      });
    }
  },
});

/** Gives up on part of a loan, once. It's spending on the loan itself, because
 * no bank paid it. One you borrowed is income instead. */
export const writeOff = mutation({
  args: {
    amount: v.number(),
    categoryId: v.id("categories"),
    date: v.string(),
    id: v.id("accounts"),
    note: v.optional(v.string()),
    requestId: v.string(),
  },
  handler: async (ctx, { id, requestId, ...entry }) => {
    const userId = await requireUserId(ctx);
    const loan = await getLoan(ctx, userId, id);
    await record(
      ctx,
      userId,
      requestId,
      clean({
        ...entry,
        accountId: id,
        kind: loan.direction === "lent" ? "spending" : "income",
      })
    );
  },
});

/** Everything that happened to a loan, newest first, with its interest. */
export const log = query({
  args: { id: v.id("accounts") },
  handler: async (ctx, { id }) => {
    await getLoan(ctx, await requireUserId(ctx), id);
    const rows = await Promise.all([
      ctx.db
        .query("transactions")
        .withIndex("by_account_date", (q) => q.eq("accountId", id))
        .collect(),
      ctx.db
        .query("transactions")
        .withIndex("by_loan", (q) => q.eq("loanId", id))
        .collect(),
    ]);
    return rows
      .flat()
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b._creationTime - a._creationTime
      );
  },
});

async function getLoan(ctx: QueryCtx, userId: string, id: Id<"accounts">) {
  const loan = await getOwned(ctx, userId, "accounts", id);
  if (loan.type !== "loan") {
    throw new ConvexError("Choose a loan");
  }
  return loan;
}

const findSaved = (ctx: QueryCtx, userId: string, requestId: string) =>
  ctx.db
    .query("transactions")
    .withIndex("by_user_request", (q) =>
      q.eq("userId", userId).eq("requestId", requestId)
    )
    .collect();

/** What a loan stores besides its money. It goes by the person's name. */
function details({ note, person, schedule }: Fields) {
  if (schedule.length > MAX_PAYMENTS) {
    throw new ConvexError(`Use up to ${MAX_PAYMENTS} payments`);
  }
  const name = cleanName(person);
  return {
    name,
    note: note?.trim() || undefined,
    person: name,
    schedule: schedule.toSorted((a, b) => a.date.localeCompare(b.date)),
  };
}

/** Money between a loan and the account it used. `out` leaves the account. */
async function toTransfer(
  ctx: MutationCtx,
  userId: string,
  out: boolean,
  loanId: Id<"accounts">,
  {
    accountId,
    amount,
    date,
    note,
  }: Pick<Fields, "accountId" | "amount" | "date" | "note">
): Promise<Entry> {
  const account = await getOwned(ctx, userId, "accounts", accountId);
  if (account.type === "loan") {
    throw new ConvexError("Choose the account the money used");
  }
  const [from, to] = out ? [accountId, loanId] : [loanId, accountId];
  return { ...clean({ amount, date, note }), from, kind: "transfer", to };
}
