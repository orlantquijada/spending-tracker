import { paginationOptsValidator } from "convex/server";
import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { isDate, nextRepeat, today } from "../shared/dates";
import {
  dueAmount,
  isActive,
  MAX_EVERY,
  MAX_PAYMENTS,
  perPayment,
} from "../shared/recurring";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation, mutation, query } from "./_generated/server";
import { listRecurring } from "./accounts";
import { getOwned, requireUserId } from "./auth";
import type { Entry } from "./ledger";
import { bill, checkCategory, record } from "./ledger";
import { cleanName } from "./names";
import { every } from "./schema";
import { labeledFields } from "./transactions";

const itemFields = v.object({
  accountId: v.id("accounts"),
  amount: v.optional(v.number()),
  auto: v.boolean(),
  categoryId: v.id("categories"),
  every,
  name: v.string(),
  subcategoryId: v.optional(v.id("categories")),
});

/** Every recurring item, oldest first. Includes stopped and finished ones,
 * because what they posted still links to them. */
export const list = query({
  args: {},
  handler: async (ctx) => await listRecurring(ctx, await requireUserId(ctx)),
});

/** What an item posted, newest first. */
export const posted = query({
  args: { id: v.id("recurring"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { id, paginationOpts }) => {
    await getOwned(ctx, await requireUserId(ctx), "recurring", id);
    return await ctx.db
      .query("transactions")
      .withIndex("by_recurring", (q) => q.eq("recurring.id", id))
      .order("desc")
      .paginate(paginationOpts);
  },
});

/** Adds an item. A retry finds its name taken, so it can't add two. An
 * installment works out its own amount from the total. */
export const create = mutation({
  args: {
    installment: v.optional(v.object({ count: v.number(), total: v.number() })),
    item: itemFields,
    nextDate: v.string(),
  },
  handler: async (
    ctx,
    { installment: plan, item, nextDate }
  ): Promise<Id<"recurring">> => {
    const userId = await requireUserId(ctx);
    if (plan) {
      await checkPlan(ctx, userId, plan, item.categoryId);
    }
    const amount = plan ? perPayment(plan) : item.amount;
    const fields = await checkItem(ctx, userId, { ...item, amount });
    checkNext(nextDate);
    const id = await ctx.db.insert("recurring", {
      ...fields,
      installment: plan && {
        count: plan.count,
        left: plan.count,
        unbilled: plan.total,
      },
      nextDate,
      startDate: nextDate,
      userId,
    });
    await ctx.scheduler.runAfter(0, internal.recurring.postItem, { id });
    return id;
  },
});

/** Changes the rule, never what it already posted. Leaving out `nextDate`
 * keeps the one it has, even if it moved while the form was open. An
 * installment's price is settled, so its amount stays. */
export const update = mutation({
  args: {
    id: v.id("recurring"),
    item: itemFields,
    nextDate: v.optional(v.string()),
  },
  handler: async (ctx, { id, item, nextDate }) => {
    const userId = await requireUserId(ctx);
    const old = await getOwned(ctx, userId, "recurring", id);
    if (!(isActive(old) && old.nextDate)) {
      throw new ConvexError("This item has ended. Add a new one");
    }
    if (old.installment) {
      await checkSpending(ctx, userId, item.categoryId);
    }
    const amount = old.installment ? old.amount : item.amount;
    const fields = await checkItem(ctx, userId, { ...item, amount }, id);
    const next = nextDate ?? old.nextDate;
    if (next !== old.nextDate) {
      checkNext(next);
      if (await isPosted(ctx, id, next)) {
        throw new ConvexError("That date is already logged. Choose another");
      }
    }
    // A new rhythm counts from the next date. Otherwise the start stays, so an
    // item from the 31st still returns to it after February.
    const same =
      next === old.nextDate &&
      item.every.count === old.every.count &&
      item.every.unit === old.every.unit;
    await ctx.db.patch("recurring", id, {
      ...fields,
      nextDate: next,
      startDate: same ? old.startDate : next,
    });
    await ctx.scheduler.runAfter(0, internal.recurring.postItem, { id });
  },
});

/** Ends an item. What it posted stays. */
export const stop = mutation({
  args: { id: v.id("recurring") },
  handler: async (ctx, { id }) => {
    await getOwned(ctx, await requireUserId(ctx), "recurring", id);
    await ctx.db.patch("recurring", id, { nextDate: undefined });
  },
});

/** Deletes an item that never logged anything. */
export const remove = mutation({
  args: { id: v.id("recurring") },
  handler: async (ctx, { id }) => {
    await getOwned(ctx, await requireUserId(ctx), "recurring", id);
    const used = await ctx.db
      .query("transactions")
      .withIndex("by_recurring", (q) => q.eq("recurring.id", id))
      .first();
    if (used) {
      throw new ConvexError("It has transactions, so it can't be deleted");
    }
    await ctx.db.delete("recurring", id);
  },
});

/** Logs what was paid for one date of a bill. `dueDate` is the date the person
 * saw, so a second phone can't pay the next one by mistake. */
export const pay = mutation({
  args: { dueDate: v.string(), entry: labeledFields, id: v.id("recurring") },
  handler: async (ctx, { dueDate, entry, id }) => {
    // One left out is empty here, not the item's.
    const { note, subcategoryId } = entry;
    const payment = { ...entry, note, subcategoryId };
    await handleOnce(ctx, await requireUserId(ctx), id, dueDate, payment);
  },
});

/** Passes over one date of a bill, and logs nothing. */
export const skip = mutation({
  args: { dueDate: v.string(), id: v.id("recurring") },
  handler: async (ctx, { dueDate, id }) =>
    await handleOnce(ctx, await requireUserId(ctx), id, dueDate),
});

async function handleOnce(
  ctx: MutationCtx,
  userId: string,
  id: Id<"recurring">,
  dueDate: string,
  payment?: Payment
) {
  if (!(await handleDate(ctx, userId, id, dueDate, payment))) {
    throw new ConvexError("This was already paid or skipped");
  }
}

/** The hourly job: starts one run for each automatic item with a date due. They
 * run apart, so one that fails can't hold back the others. */
export const postDue = internalMutation({
  args: {},
  handler: async (ctx) => {
    const items = await ctx.db
      .query("recurring")
      .withIndex("by_auto_next", (q) =>
        q.eq("auto", true).gt("nextDate", undefined).lte("nextDate", today())
      )
      // ponytail: the most runs Convex starts from here, so any others wait an
      // hour. Page through them if that many are ever due at once.
      .take(1000);
    await Promise.all(
      items
        .filter(isActive)
        .map(({ _id: id }) =>
          ctx.scheduler.runAfter(0, internal.recurring.postItem, { id })
        )
    );
  },
});

/** Posts one date, then runs again for the next one until it catches up. */
export const postItem = internalMutation({
  args: { id: v.id("recurring") },
  handler: async (ctx, { id }) => {
    if (await postNext(ctx, id)) {
      await ctx.scheduler.runAfter(0, internal.recurring.postItem, { id });
    }
  },
});

function checkNext(date: string) {
  if (!isDate(date) || date < today()) {
    throw new ConvexError("Choose today or a later date");
  }
}

async function checkPlan(
  ctx: MutationCtx,
  userId: string,
  { count, total }: { count: number; total: number },
  categoryId: Id<"categories">
) {
  if (!(Number.isInteger(count) && count >= 2 && count <= MAX_PAYMENTS)) {
    throw new ConvexError(`Enter 2 to ${MAX_PAYMENTS} payments`);
  }
  if (!(isAmount(total) && total >= count)) {
    throw new ConvexError("Enter an amount greater than zero");
  }
  await checkSpending(ctx, userId, categoryId);
}

// Income would pay a card back while its unbilled part still shrinks.
async function checkSpending(
  ctx: MutationCtx,
  userId: string,
  categoryId: Id<"categories">
) {
  const { kind } = await getOwned(ctx, userId, "categories", categoryId);
  if (kind !== "spending") {
    throw new ConvexError("Only spending can be an installment");
  }
}

// `id` is the item being edited, which may keep its own name.
async function checkItem(
  ctx: MutationCtx,
  userId: string,
  item: Infer<typeof itemFields>,
  id?: Id<"recurring">
) {
  const { amount, auto } = item;
  if (amount === undefined ? auto : !isAmount(amount)) {
    throw new ConvexError("Enter an amount greater than zero");
  }
  const { count } = item.every;
  if (!(Number.isInteger(count) && count >= 1 && count <= MAX_EVERY)) {
    throw new ConvexError(`Repeat every 1 to ${MAX_EVERY}`);
  }
  const account = await getOwned(ctx, userId, "accounts", item.accountId);
  if (account.archived || account.type === "goal" || account.type === "loan") {
    throw new ConvexError("Choose a cash, debit, or credit account");
  }
  await checkCategory(ctx, userId, item);
  const name = cleanName(item.name);
  const taken = (await listRecurring(ctx, userId)).some(
    (other: Doc<"recurring">) =>
      other._id !== id &&
      isActive(other) &&
      other.name.toLowerCase() === name.toLowerCase()
  );
  if (taken) {
    throw new ConvexError(`${name} already exists`);
  }
  // Names every optional field, so editing one to empty clears it.
  return { ...item, amount, name, subcategoryId: item.subcategoryId };
}

const isAmount = (amount: number) => Number.isSafeInteger(amount) && amount > 0;

// An item's nextDate moves in the same mutation that posts or skips it, so a
// date is handled once however often this runs.

/** Posts an automatic item's next date if it has come. Returns true when it
 * did, so the job runs again for any other date it missed. */
export async function postNext(ctx: MutationCtx, id: Id<"recurring">) {
  const item = await ctx.db.get("recurring", id);
  if (
    !(item?.auto && item.nextDate && isActive(item)) ||
    item.nextDate > today()
  ) {
    return false;
  }
  const { accountId, nextDate } = item;
  const amount = dueAmount(item);
  if (amount === undefined) {
    throw new ConvexError("Enter an amount");
  }
  const payment = { accountId, amount, date: nextDate };
  return await handleDate(ctx, item.userId, id, nextDate, payment);
}

type Labeled = Extract<Entry, { categoryId: unknown }>;
/** What it leaves out comes from the item. */
type Payment = Partial<Labeled> &
  Pick<Labeled, "accountId" | "amount" | "date">;

/** Pays one date, or skips it when there's no payment. Returns false, and does
 * nothing, if that date was already handled. */
export async function handleDate(
  ctx: MutationCtx,
  userId: string,
  id: Id<"recurring">,
  dueDate: string,
  payment?: Payment
) {
  const item = await getOwned(ctx, userId, "recurring", id);
  if (item.nextDate !== dueDate) {
    return false;
  }
  let { installment } = item;
  if (payment) {
    const billed = installment && bill(installment, payment.amount, 1);
    const { categoryId, name: note, subcategoryId } = item;
    const entry = { categoryId, note, subcategoryId, ...payment };
    const category = await getOwned(
      ctx,
      userId,
      "categories",
      entry.categoryId
    );
    const saved = await record(
      ctx,
      userId,
      `${id}:${dueDate}`,
      { ...entry, kind: category.kind },
      { dueDate, id }
    );
    installment = saved ? billed : installment;
  }
  await ctx.db.patch("recurring", id, {
    installment,
    nextDate: await nextOpen(ctx, item, dueDate),
  });
  return true;
}

/** The next date with nothing logged. One paid early can come up again when the
 * rule moves to an earlier date. */
async function nextOpen(
  ctx: MutationCtx,
  item: Doc<"recurring">,
  after: string
): Promise<string> {
  const next = nextRepeat(item.startDate, item.every, after);
  return (await isPosted(ctx, item._id, next))
    ? await nextOpen(ctx, item, next)
    : next;
}

const isPosted = async (ctx: MutationCtx, id: Id<"recurring">, date: string) =>
  (await ctx.db
    .query("transactions")
    .withIndex("by_recurring", (q) =>
      q.eq("recurring.id", id).eq("recurring.dueDate", date)
    )
    .first()) !== null;
