import { ConvexError, v } from "convex/values";
import { isDate } from "../shared/dates";
import type { Todo } from "../shared/todo";
import type { Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { listAccounts, listRecurring } from "./accounts";
import { requireUserId } from "./auth";

type Accounts = Awaited<ReturnType<typeof listAccounts>>;
type Row = Todo<Id<"accounts">>;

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
    const rows = [...cards(accounts)];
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
