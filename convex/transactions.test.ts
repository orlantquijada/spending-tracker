import { afterEach, expect, setSystemTime, test } from "bun:test";
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import type { Entry } from "./ledger";
import { record } from "./ledger";
import schema from "./schema";
import {
  addBank,
  addCard,
  addCategory,
  balanceOf,
  checkSums,
  idOf,
} from "./testing.helpers";

const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./accounts.ts": () => import("./accounts"),
  "./transactions.ts": () => import("./transactions"),
};

afterEach(() => {
  setSystemTime();
});

// "me" owns the helpers' records.
async function setup() {
  setSystemTime(new Date("2027-01-10T04:00:00Z"));
  const t = convexTest(schema, modules);
  const run = <T>(step: (ctx: MutationCtx) => Promise<T>) =>
    t.run((ctx) => step(ctx as MutationCtx));
  const ids = await run(async (ctx) => ({
    bank: await addBank(ctx),
    food: await addCategory(ctx),
  }));
  const lunch = {
    accountId: ids.bank,
    amount: 25_000,
    categoryId: ids.food,
    date: "2027-01-09",
    kind: "spending",
  } as const;
  return {
    ...ids,
    ben: t.withIdentity({ tokenIdentifier: "ben" }),
    lunch,
    me: t.withIdentity({ tokenIdentifier: "me" }),
    run,
  };
}

test("nobody can see, change, or delete another person's transaction", async () => {
  const { bank, ben, lunch, me, run } = await setup();
  await me.mutation(api.transactions.save, { entry: lunch, requestId: "a" });
  const id = await run((ctx) => idOf(ctx, "a"));
  expect(await ben.query(api.transactions.get, { id })).toBeNull();
  const steps = [
    ben.mutation(api.transactions.save, { entry: lunch, requestId: "b" }),
    ben.mutation(api.transactions.update, { entry: lunch, id }),
    ben.mutation(api.transactions.remove, { id }),
  ];
  for (const result of await Promise.allSettled(steps)) {
    expect(result).toMatchObject({ reason: { data: "Not found" } });
  }
  expect(await run((ctx) => balanceOf(ctx, bank))).toBe(-25_000);
});

test("a month adds up its own spending and income, but not transfers", async () => {
  const { bank, food, lunch, me, run } = await setup();
  const [card, theirs, pay] = await run(async (ctx) => [
    await addCard(ctx),
    await addBank(ctx, "ben"),
    await addCategory(ctx, { kind: "income" }),
  ]);
  const entries: Entry[] = [
    { ...lunch, date: "2026-11-30" },
    { ...lunch, amount: 100, date: "2026-12-01" },
    { ...lunch, amount: 20, date: "2026-12-31" },
    { ...lunch, accountId: card, amount: 3, date: "2026-12-31" },
    { ...lunch, categoryId: pay, date: "2026-12-15", kind: "income" },
    { ...lunch, date: "2027-01-01" },
    { amount: 5, date: "2026-12-15", from: bank, kind: "transfer", to: card },
  ];
  await run(async (ctx) => {
    for (const [i, entry] of entries.entries()) {
      // biome-ignore lint/performance/noAwaitInLoops: one ledger write at a time.
      await record(ctx, "me", `${i}`, entry);
    }
    await record(ctx, "ben", "ben", {
      ...lunch,
      accountId: theirs,
      categoryId: await addCategory(ctx, { userId: "ben" }),
      date: "2026-12-15",
    });
  });
  expect(
    await me.query(api.transactions.summary, { month: "2026-12" })
  ).toEqual([
    { accountId: bank, amount: 120, categoryId: food, kind: "spending" },
    { accountId: bank, amount: 25_000, categoryId: pay, kind: "income" },
    { accountId: card, amount: 3, categoryId: food, kind: "spending" },
  ]);
});

test("editing interest keeps its loan", async () => {
  const { bank, lunch, me, run } = await setup();
  const loanId = await run((ctx) =>
    ctx.db.insert("accounts", {
      archived: false,
      balance: 0,
      direction: "borrowed",
      name: "Ana",
      person: "Ana",
      schedule: [],
      type: "loan",
      userId: "me",
    })
  );
  await run((ctx) => record(ctx, "me", "interest", { ...lunch, loanId }));
  const id = await run((ctx) => idOf(ctx, "interest"));
  await me.mutation(api.transactions.update, {
    entry: { ...lunch, amount: 100, note: "  " },
    id,
  });
  const row = await me.query(api.transactions.get, { id });
  expect(row).toMatchObject({ amount: -100, loanId });
  expect(row).not.toHaveProperty("note");
  expect(await run((ctx) => balanceOf(ctx, bank))).toBe(-100);
});

test("an opening balance can't be deleted", async () => {
  const { me, run } = await setup();
  await me.mutation(api.accounts.create, {
    account: { balance: 5000, name: "Cash", type: "cash" },
    requestId: "cash",
  });
  const id = await run((ctx) => idOf(ctx, "cash"));
  await expect(me.mutation(api.transactions.remove, { id })).rejects.toThrow(
    "balance"
  );
  await run(checkSums);
});
