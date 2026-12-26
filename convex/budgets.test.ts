import { afterEach, expect, setSystemTime, test } from "bun:test";
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import { record } from "./ledger";
import schema from "./schema";
import { addBank, addCard, addCategory } from "./testing.helpers";

const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./budgets.ts": () => import("./budgets"),
  "./todo.ts": () => import("./todo"),
};

afterEach(() => {
  setSystemTime();
});

// "me" owns the helpers' records.
async function setup() {
  setSystemTime(new Date("2027-03-20T04:00:00Z"));
  const t = convexTest(schema, modules);
  const run = <T>(step: (ctx: MutationCtx) => Promise<T>) =>
    t.run((ctx) => step(ctx as MutationCtx));
  const ids = await run(async (ctx) => {
    const food = await addCategory(ctx, { name: "Food" });
    return {
      bank: await addBank(ctx),
      card: await addCard(ctx),
      food,
      lunch: await addCategory(ctx, { name: "Lunch", parentId: food }),
      pay: await addCategory(ctx, { kind: "income", name: "Salary" }),
      rent: await addCategory(ctx, { name: "Rent" }),
    };
  });
  return {
    ...ids,
    ben: t.withIdentity({ tokenIdentifier: "ben" }),
    me: t.withIdentity({ tokenIdentifier: "me" }),
    run,
  };
}

const monthly = {
  amount: 100_000,
  every: { count: 1, unit: "month" },
  startDate: "2027-01-31",
} as const;
const weekly = {
  amount: 50_000,
  every: { count: 1, unit: "week" },
  startDate: "2027-03-14",
} as const;

test("a budget counts its own category, from its first day to its last", async () => {
  const { bank, card, food, lunch, me, rent, run } = await setup();
  const spend = (amount: number, date: string, sub = false, other = false) =>
    run((ctx) =>
      record(ctx, "me", `${amount} ${date}`, {
        accountId: sub ? card : bank,
        amount,
        categoryId: other ? rent : food,
        date,
        kind: "spending",
        subcategoryId: sub ? lunch : undefined,
      })
    );
  // From Jan 31, the second month starts on Feb 28 and ends on Mar 30.
  await spend(1, "2027-02-27");
  await spend(20, "2027-02-28");
  await spend(300, "2027-03-13", true);
  await spend(4000, "2027-03-14", true);
  await spend(50_000, "2027-03-20");
  await spend(600_000, "2027-03-15", false, true);
  const foodId = await me.mutation(api.budgets.create, {
    ...monthly,
    categoryId: food,
  });
  await me.mutation(api.budgets.create, { ...weekly, categoryId: lunch });

  const list = (today: string) => me.query(api.budgets.list, { today });
  expect(await list("2027-03-20")).toMatchObject([
    { from: "2027-02-28", name: "Food", spent: 54_320, to: "2027-03-30" },
    { from: "2027-03-14", name: "Food: Lunch", spent: 4000, to: "2027-03-20" },
  ]);
  expect(await list("2027-03-21")).toMatchObject([
    { spent: 54_320 },
    { from: "2027-03-21", spent: 0 },
  ]);
  // The one before.
  expect(
    await me.query(api.budgets.get, { day: "2027-02-27", id: foodId })
  ).toMatchObject({ from: "2027-01-31", rows: [{ amount: -1 }], spent: 1 });
});

test("a budget waits in To do from nine tenths until its period ends", async () => {
  const { bank, food, me, run } = await setup();
  await me.mutation(api.budgets.create, { ...weekly, categoryId: food });
  const spend = (amount: number) =>
    run((ctx) =>
      record(ctx, "me", String(amount), {
        accountId: bank,
        amount,
        categoryId: food,
        date: "2027-03-20",
        kind: "spending",
      })
    );
  const todo = (today: string) => me.query(api.todo.list, { today });
  await spend(44_999);
  expect(await todo("2027-03-20")).toEqual([]);
  await spend(1);
  expect(await todo("2027-03-20")).toMatchObject([
    { date: "2027-03-20", spent: 45_000, type: "budget" },
  ]);
  expect(await todo("2027-03-21")).toEqual([]);
});

test("a category has one budget, and only its owner can use it", async () => {
  const { ben, food, me, pay } = await setup();
  const budget = { ...monthly, categoryId: food };
  await expect(ben.mutation(api.budgets.create, budget)).rejects.toThrow(
    "Not found"
  );
  await expect(
    me.mutation(api.budgets.create, { ...budget, categoryId: pay })
  ).rejects.toThrow("spending category");
  await expect(
    me.mutation(api.budgets.create, { ...budget, startDate: "+010000-01" })
  ).rejects.toThrow("valid date");

  const id = await me.mutation(api.budgets.create, budget);
  // A retry finds the first one. A different one doesn't replace it.
  expect(await me.mutation(api.budgets.create, budget)).toBe(id);
  await expect(
    me.mutation(api.budgets.create, { ...budget, amount: 1 })
  ).rejects.toThrow("Food already has a budget");

  const day = "2027-03-20";
  expect(await ben.query(api.budgets.get, { day, id })).toBeNull();
  await expect(
    ben.mutation(api.budgets.update, { ...monthly, amount: 1, id })
  ).rejects.toThrow("Not found");
  await expect(ben.mutation(api.budgets.remove, { id })).rejects.toThrow(
    "Not found"
  );
  expect(await me.query(api.budgets.list, { today: day })).toMatchObject([
    { amount: 100_000 },
  ]);
});
