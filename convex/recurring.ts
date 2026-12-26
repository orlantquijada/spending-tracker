import { ConvexError } from "convex/values";
import { nextRepeat, today } from "../shared/dates";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { getOwned } from "./auth";
import { record } from "./ledger";

// An item's nextDate moves in the same mutation that posts or skips it, so a
// date is handled once however often this runs.

/** Posts an automatic item's next date if it has come. Returns true when it
 * did, so the job runs again for any other date it missed. */
export async function postNext(ctx: MutationCtx, id: Id<"recurring">) {
  const item = await ctx.db.get(id);
  if (!(item?.auto && item.nextDate) || item.nextDate > today()) {
    return false;
  }
  const { accountId, amount, installment, nextDate } = item;
  if (amount === undefined) {
    throw new ConvexError("Enter an amount");
  }
  const unbilled = installment?.unbilled ?? amount;
  await handleDate(ctx, item.userId, id, nextDate, {
    accountId,
    // The last payment takes the centavos that didn't divide evenly.
    amount: installment?.left === 1 ? unbilled : Math.min(amount, unbilled),
    date: nextDate,
  });
  return true;
}

/** Pays one date, or skips it when there's no payment. Does nothing if that
 * date was already handled. */
export async function handleDate(
  ctx: MutationCtx,
  userId: string,
  id: Id<"recurring">,
  dueDate: string,
  payment?: { accountId: Id<"accounts">; amount: number; date: string }
) {
  const item = await getOwned(ctx, userId, id);
  if (item.nextDate !== dueDate) {
    return;
  }
  let { installment } = item;
  if (payment) {
    if (installment && payment.amount > installment.unbilled) {
      throw new ConvexError("That's more than what's left to pay");
    }
    const { categoryId, name, subcategoryId } = item;
    const { kind } = await getOwned(ctx, userId, categoryId);
    const saved = await record(
      ctx,
      userId,
      `${id}:${dueDate}`,
      [{ ...payment, categoryId, kind, note: name, subcategoryId }],
      { dueDate, id }
    );
    if (saved && installment) {
      installment = {
        ...installment,
        left: installment.left - 1,
        unbilled: installment.unbilled - payment.amount,
      };
    }
  }
  await ctx.db.patch(id, {
    installment,
    nextDate:
      installment?.unbilled === 0
        ? undefined
        : nextRepeat(item.startDate, item.every, dueDate),
  });
}
