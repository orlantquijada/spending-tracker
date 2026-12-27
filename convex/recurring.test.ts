import { afterEach, expect, setSystemTime, test } from "bun:test";
import type { Every } from "../shared/dates";
import { api, internal } from "./_generated/api";
import { remove } from "./ledger";
import {
  addBank,
  addCard,
  addCategory,
  at,
  balanceOf,
  idOf,
  openApp,
} from "./testing.helpers";

afterEach(() => {
  setSystemTime();
});

const monthly: Every = { count: 1, unit: "month" };

test("one failing item doesn't hold back anyone else's", async () => {
  const app = openApp();
  const { broken, mine, theirs } = await app.on("2027-01-30", async (ctx) => {
    const rent = {
      amount: 500_000,
      auto: true,
      every: monthly,
      name: "Rent",
      nextDate: "2027-01-31",
      startDate: "2027-01-31",
    };
    const add = async (userId: string) => {
      const accountId = await addBank(ctx, userId);
      const categoryId = await addCategory(ctx, { userId });
      await ctx.db.insert("recurring", {
        ...rent,
        accountId,
        categoryId,
        userId,
      });
      return accountId;
    };
    const ids = {
      broken: await add("me"),
      mine: await add("me"),
      theirs: await add("them"),
    };
    // Nothing in the app can do this, so it stands in for any failure.
    await ctx.db.patch("accounts", ids.broken, { archived: true });
    return ids;
  });
  app.go("2027-03-31");
  await app.t.mutation(internal.recurring.postDue, {});
  await app.settle();
  await app.run(async (ctx) => {
    expect(await balanceOf(ctx, broken)).toBe(0);
    expect(await balanceOf(ctx, mine)).toBe(-1_500_000);
    expect(await balanceOf(ctx, theirs)).toBe(-1_500_000);
  });
});

test("an item needs its own details, and a name nothing else uses", async () => {
  const app = openApp();
  const { ids, salary, theirs } = await app.on("2027-01-10", async (ctx) => ({
    ids: {
      accountId: await addBank(ctx),
      categoryId: await addCategory(ctx),
    },
    salary: await addCategory(ctx, { kind: "income" }),
    theirs: {
      accountId: await addBank(ctx, "them"),
      categoryId: await addCategory(ctx, { userId: "them" }),
    },
  }));
  const good = {
    ...ids,
    amount: 54_900,
    auto: true,
    every: monthly,
    name: "Netflix",
  };
  const plan = (count: number, total: number) => ({ count, total });
  const add = (
    item: typeof good,
    nextDate = "2027-01-15",
    installment?: ReturnType<typeof plan>
  ) => app.me.mutation(api.recurring.create, { installment, item, nextDate });
  const id = await add(good);

  const other = { ...good, name: "Gym" };
  for (const [error, step] of [
    ["already exists", () => add({ ...good, name: " netflix " })],
    ["today or a later", () => add(other, "2027-01-09")],
    ["Not found", () => add({ ...other, accountId: theirs.accountId })],
    ["Not found", () => add({ ...other, categoryId: theirs.categoryId })],
    ["greater than zero", () => add({ ...other, amount: undefined as never })],
    ["greater than zero", () => add({ ...other, amount: 0.5 })],
    [
      "Only spending",
      () => add({ ...other, categoryId: salary }, "2027-01-15", plan(3, 9)),
    ],
    ["2 to 360 payments", () => add(other, "2027-01-15", plan(1, 9))],
    ["greater than zero", () => add(other, "2027-01-15", plan(10, 9))],
    [
      "Repeat every",
      () => add({ ...other, every: { count: 0, unit: "month" } }),
    ],
    ["Not found", () => app.them.mutation(api.recurring.stop, { id })],
    ["Not found", () => app.them.mutation(api.recurring.remove, { id })],
    [
      "Not found",
      () =>
        app.them.mutation(api.recurring.update, {
          id,
          item: { ...good, ...theirs },
        }),
    ],
    [
      "Not found",
      () =>
        app.them.query(api.recurring.posted, {
          id,
          paginationOpts: { cursor: null, numItems: 5 },
        }),
    ],
  ] as const) {
    // biome-ignore lint/performance/noAwaitInLoops: one failure at a time.
    await expect(step()).rejects.toThrow(error);
  }
  // Once it's stopped, its name is free.
  await app.me.mutation(api.recurring.stop, { id });
  const again = await add(good);
  await app.me.mutation(api.recurring.remove, { id });
  expect(await app.me.query(api.recurring.list)).toMatchObject([
    { _id: again },
  ]);
});

test("a date paid early doesn't come up again when the bill moves back", async () => {
  const app = openApp();
  const ids = await app.on("2027-01-10", async (ctx) => ({
    accountId: await addBank(ctx),
    categoryId: await addCategory(ctx),
  }));
  const item = {
    ...ids,
    auto: false,
    every: { count: 1, unit: "week" } as const,
    name: "Rent",
  };
  const id = await app.me.mutation(api.recurring.create, {
    item,
    nextDate: "2027-01-17",
  });
  const next = async () =>
    at(await app.me.query(api.recurring.list), 0).nextDate;
  const pay = (dueDate: string) =>
    app.me.mutation(api.recurring.pay, {
      dueDate,
      entry: { ...ids, amount: 100, date: "2027-01-10", kind: "spending" },
      id,
    });
  await pay("2027-01-17");
  await expect(app.me.mutation(api.recurring.remove, { id })).rejects.toThrow(
    "transactions"
  );
  await app.me.mutation(api.recurring.update, {
    id,
    item,
    nextDate: "2027-01-10",
  });
  await app.me.mutation(api.recurring.skip, { dueDate: "2027-01-10", id });
  await expect(pay("2027-01-10")).rejects.toThrow("already paid");
  expect(await next()).toBe("2027-01-24");

  // Moving the bill again, then deleting its older payment, reopens nothing.
  await pay("2027-01-24");
  await app.me.mutation(api.recurring.update, {
    id,
    item,
    nextDate: "2027-03-05",
  });
  await app.run(async (ctx) =>
    remove(ctx, "me", await idOf(ctx, `${id}:2027-01-17`))
  );
  expect(await next()).toBe("2027-03-05");
});

test("₱100 over 3 months posts all of it, and the card holds the rest until then", async () => {
  const app = openApp();
  const ids = await app.on("2027-01-10", async (ctx) => ({
    accountId: await addCard(ctx),
    categoryId: await addCategory(ctx),
  }));
  const item = { ...ids, auto: true, every: monthly, name: "Phone" };
  const id = await app.me.mutation(api.recurring.create, {
    installment: { count: 3, total: 10_000 },
    item,
    nextDate: "2027-01-10",
  });
  await app.settle();
  // Editing keeps the price, whatever amount an app sends.
  await app.me.mutation(api.recurring.update, {
    id,
    item: { ...item, amount: 99, name: "New phone" },
  });
  const categoryId = await app.run((ctx) =>
    addCategory(ctx, { kind: "income" })
  );
  await expect(
    app.me.mutation(api.recurring.update, { id, item: { ...item, categoryId } })
  ).rejects.toThrow("Only spending");
  const card = async (today: string) =>
    (await app.me.query(api.accounts.list, { today }))[0];
  // The limit is ₱50,000. ₱33.33 is owed, and ₱66.67 isn't billed yet.
  expect(await card("2027-01-10")).toMatchObject({
    balance: -3333,
    card: { available: 4_990_000 },
  });
  app.go("2028-01-10");
  await app.t.mutation(internal.recurring.postDue, {});
  await app.settle();
  await app.run(async (ctx) => {
    const rows = await ctx.db.query("transactions").collect();
    expect(rows.map(({ amount, date }) => [date, amount])).toEqual([
      ["2027-01-10", -3333],
      ["2027-02-10", -3333],
      ["2027-03-10", -3334],
    ]);
  });
});
