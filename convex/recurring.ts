import { ConvexError } from "convex/values";
import { nextRepeat } from "../shared/dates";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { record } from "./ledger";

// An item's nextDate moves in the same write that posts or skips it, so a
// date is handled once however often this runs.

/** Posts every date up to today. Safe to run late or again. */
export async function postDue(
  ctx: MutationCtx,
  id: Id<"recurring">,
  today: string
) {
  const item = await ctx.db.get(id);
  if (!(item?.auto && item.nextDate) || item.nextDate > today) {
    return;
  }
  const { accountId, amount, installment, nextDate } = item;
  if (amount === undefined) {
    throw new ConvexError("Enter an amount");
  }
  const unbilled = installment?.unbilled ?? amount;
  await handleDate(ctx, id, nextDate, {
    accountId,
    // The last payment takes the centavos that didn't divide evenly.
    amount: installment?.left === 1 ? unbilled : Math.min(amount, unbilled),
    date: nextDate,
  });
  await postDue(ctx, id, today);
}

/** Pays or skips one date, or does nothing if it was already handled. The
 * caller checks that the item belongs to the user. */
export async function handleDate(
  ctx: MutationCtx,
  id: Id<"recurring">,
  dueDate: string,
  payment?: { accountId: Id<"accounts">; amount: number; date: string }
) {
  const item = await ctx.db.get(id);
  if (item?.nextDate !== dueDate) {
    return;
  }
  let { installment } = item;
  if (payment) {
    await record(ctx, item.userId, `${id}:${dueDate}`, {
      ...payment,
      categoryId: item.categoryId,
      kind: item.kind,
      note: item.name,
      recurring: { dueDate, id },
      subcategoryId: item.subcategoryId,
    });
    installment = installment && {
      ...installment,
      left: installment.left - 1,
      unbilled: installment.unbilled - payment.amount,
    };
  }
  const done =
    installment && (installment.left <= 0 || installment.unbilled <= 0);
  await ctx.db.patch(id, {
    installment,
    nextDate: done
      ? undefined
      : nextRepeat(item.startDate, item.every, dueDate),
  });
}
