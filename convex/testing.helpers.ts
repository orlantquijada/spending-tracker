import { expect, setSystemTime } from "bun:test";
import { sleep } from "bun";
import { convexTest } from "convex-test";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { postNext } from "./recurring";
import schema from "./schema";

// Setup the ledger's tests share. Convex skips files with two dots, so this
// never deploys.

// convex-test finds functions by path; bun has no import.meta.glob.
const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./accounts.ts": () => import("./accounts"),
  "./loans.ts": () => import("./loans"),
  "./recurring.ts": () => import("./recurring"),
  "./todo.ts": () => import("./todo"),
  "./transactions.ts": () => import("./transactions"),
};

/** An item that has to be there. */
export function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) {
    throw new Error(`Nothing at ${index}`);
  }
  return item;
}

export const ME = "me";
export const every = { count: 1, unit: "month" } as const;

export const history = (ctx: MutationCtx, id: Id<"accounts">) =>
  ctx.db
    .query("transactions")
    .withIndex("by_account_date", (q) => q.eq("accountId", id))
    .collect();

export const balanceOf = async (ctx: MutationCtx, id: Id<"accounts">) =>
  (await ctx.db.get("accounts", id))?.balance ?? Number.NaN;

export const idOf = async (
  ctx: MutationCtx,
  requestId: string,
  userId = ME
) => {
  const row = await ctx.db
    .query("transactions")
    .withIndex("by_user_request", (q) =>
      q.eq("userId", userId).eq("requestId", requestId)
    )
    .first();
  if (!row) {
    throw new Error(`No ${requestId}`);
  }
  return row._id;
};

export type On = <T>(
  date: string,
  step: (ctx: MutationCtx) => Promise<T>
) => Promise<T>;

/** An empty database. `on` runs a step as one transaction just after midnight
 * in Manila, while UTC is still a day behind. A step that throws saves nothing. */
export function openLedger(): On {
  const t = convexTest(schema, modules);
  return (date, step) => {
    setSystemTime(new Date(`${date}T00:30:00+08:00`));
    return t.run((ctx) => step(ctx as MutationCtx));
  };
}

/** An empty database with the app's functions and scheduled jobs. `me` owns the
 * helpers' records. */
export function openApp() {
  const t = convexTest(schema, modules);
  const go = (date: string) =>
    setSystemTime(new Date(`${date}T00:30:00+08:00`));
  const run = <T>(step: (ctx: MutationCtx) => Promise<T>) =>
    t.run((ctx) => step(ctx as MutationCtx));
  /** Waits for scheduled functions, and any they start. convex-test's own wait
   * can give up early while the clock is set. */
  const settle = async (): Promise<void> => {
    const waiting = await run(async (ctx) =>
      (await ctx.db.system.query("_scheduled_functions").collect()).some(
        ({ state }) => state.kind === "pending" || state.kind === "inProgress"
      )
    );
    if (waiting) {
      await sleep(0);
      await settle();
    }
  };
  return {
    go,
    me: t.withIdentity({ tokenIdentifier: ME }),
    on: <T>(date: string, step: (ctx: MutationCtx) => Promise<T>) => {
      go(date);
      return run(step);
    },
    run,
    settle,
    t,
    them: t.withIdentity({ tokenIdentifier: "them" }),
  };
}

/** Checks that every balance is still the sum of its history. */
export async function checkSums(ctx: MutationCtx) {
  const accounts = await ctx.db.query("accounts").collect();
  const sums = await Promise.all(
    accounts.map(async ({ _id }) =>
      (await history(ctx, _id)).reduce((sum, row) => sum + row.amount, 0)
    )
  );
  expect(accounts.map(({ balance }) => balance)).toEqual(sums);
}

export const base = {
  archived: false,
  balance: 0,
  name: "Account",
  userId: ME,
};

export const addBank = (ctx: MutationCtx, userId = ME) =>
  ctx.db.insert("accounts", { ...base, type: "debit", userId });

export const addCard = (ctx: MutationCtx) =>
  ctx.db.insert("accounts", {
    ...base,
    dueDay: 15,
    limit: 5_000_000,
    statementDay: 25,
    type: "credit",
  });

export const addCategory = (
  ctx: MutationCtx,
  fields: Partial<Doc<"categories">> = {}
) =>
  ctx.db.insert("categories", {
    archived: false,
    color: 0,
    kind: "spending",
    name: "Category",
    userId: ME,
    ...fields,
  });

export const addInstallment = (
  ctx: MutationCtx,
  accountId: Id<"accounts">,
  categoryId: Id<"categories">,
  {
    amount,
    auto = true,
    count,
    startDate,
    total,
  }: {
    amount: number;
    auto?: boolean;
    count: number;
    startDate: string;
    total: number;
  }
) =>
  ctx.db.insert("recurring", {
    accountId,
    amount,
    auto,
    categoryId,
    every,
    installment: { count, left: count, unbilled: total },
    name: "Installment",
    nextDate: startDate,
    startDate,
    userId: ME,
  });

/** What the hourly job does: one date at a time until none are due. */
export async function runJob(ctx: MutationCtx, id: Id<"recurring">) {
  if (await postNext(ctx, id)) {
    await runJob(ctx, id);
  }
}
