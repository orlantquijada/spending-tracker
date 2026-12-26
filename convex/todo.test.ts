import { afterEach, expect, setSystemTime, test } from "bun:test";
import { api } from "./_generated/api";
import { record } from "./ledger";
import {
  addBank,
  addCard,
  addCategory,
  balanceOf,
  openApp,
} from "./testing.helpers";

afterEach(() => {
  setSystemTime();
});

test("a card waits from closing until its statement is paid", async () => {
  const { me, on, them } = openApp();
  const list = (user: "me" | "them", today: string) =>
    ({ me, them })[user].query(api.todo.list, { today });
  const { bank, card } = await on("2027-01-20", async (ctx) => {
    const ids = { bank: await addBank(ctx), card: await addCard(ctx) };
    await record(ctx, "me", "buy", {
      accountId: ids.card,
      amount: 240_000,
      categoryId: await addCategory(ctx),
      date: "2027-01-20",
      kind: "spending",
    });
    return ids;
  });
  // It closes on the 25th.
  expect(await list("me", "2027-01-25")).toEqual([]);
  const pay = (amount: number, date: string) =>
    on(date, (ctx) =>
      record(ctx, "me", date, {
        amount,
        date,
        from: bank,
        kind: "transfer",
        to: card,
      })
    );
  await pay(100_000, "2027-02-01");
  expect(await list("me", "2027-02-01")).toMatchObject([
    { accountId: card, date: "2027-02-15", full: 140_000, type: "card" },
  ]);
  expect(await list("them", "2027-02-01")).toEqual([]);
  await pay(140_000, "2027-02-10");
  expect(await list("me", "2027-02-10")).toEqual([]);
});

test("a bill waits until it's paid once, and warns while the bank can't cover it", async () => {
  const app = openApp();
  const ids = await app.on("2027-01-20", async (ctx) => {
    const accountId = await addBank(ctx);
    const spending = await addCategory(ctx);
    const income = await addCategory(ctx, { kind: "income" });
    await record(ctx, "me", "start", {
      accountId,
      amount: 100_000,
      categoryId: income,
      date: "2027-01-20",
      kind: "income",
    });
    const add = (
      name: string,
      nextDate: string,
      amount: number,
      fields: { auto?: boolean; categoryId?: typeof income } = {}
    ) =>
      ctx.db.insert("recurring", {
        accountId,
        amount,
        auto: false,
        categoryId: spending,
        every: { count: 1, unit: "month" },
        name,
        nextDate,
        startDate: nextDate,
        userId: "me",
        ...fields,
      });
    const rent = await add("Rent", "2027-01-22", 70_000);
    await add("Water", "2027-01-27", 50_000);
    await add("Gig", "2027-01-23", 500_000, { categoryId: income });
    const pay = await add("Pay", "2027-01-25", 15_000, {
      auto: true,
      categoryId: income,
    });
    return { accountId, pay, rent, spending };
  });
  const names = async (today: string) =>
    (await app.me.query(api.todo.list, { today })).map((row) => [
      row.type,
      row.name,
      row.date,
    ]);
  const rent = ["bill", "Rent", "2027-01-22"];
  const gig = ["bill", "Gig", "2027-01-23"];
  const water = ["bill", "Water", "2027-01-27"];

  // 1,000 − 700 leaves 300, so it's fine until Water is within 7 days.
  expect(await names("2027-01-19")).toEqual([rent, gig]);
  // Then 300 + 150 − 500 is 50 short. The gig may not come, so it's left out.
  const low = ["low", "Account", "2027-01-27"];
  expect(await names("2027-01-20")).toEqual([rent, gig, low, water]);
  const [, , warning] = await app.me.query(api.todo.list, {
    today: "2027-01-20",
  });
  expect(warning).toMatchObject({ short: 5000 });
  expect(await app.them.query(api.todo.list, { today: "2027-01-20" })).toEqual(
    []
  );

  // Two phones pay it, and only the first counts.
  const pay = (user: typeof app.me, amount: number) =>
    user.mutation(api.recurring.pay, {
      dueDate: "2027-01-22",
      entry: {
        accountId: ids.accountId,
        amount,
        categoryId: ids.spending,
        date: "2027-01-20",
        kind: "spending",
      },
      id: ids.rent,
    });
  await expect(pay(app.them, 60_000)).rejects.toThrow("Not found");
  await pay(app.me, 60_000);
  await expect(pay(app.me, 70_000)).rejects.toThrow("already paid");
  expect(await app.run((ctx) => balanceOf(ctx, ids.accountId))).toBe(40_000);
  // 400 + 150 − 500 covers it.
  expect(await names("2027-01-20")).toEqual([gig, water]);
  // Below zero, pay that lands on a due date doesn't hide what it can't cover:
  // 400 − 700 + 500 − 500 is 300 short.
  await app.run(async (ctx) => {
    await record(ctx, "me", "tv", {
      accountId: ids.accountId,
      amount: 70_000,
      categoryId: ids.spending,
      date: "2027-01-20",
      kind: "spending",
    });
    const nextDate = "2027-01-27";
    await ctx.db.patch("recurring", ids.pay, { amount: 50_000, nextDate });
  });
  expect(
    (await app.me.query(api.todo.list, { today: "2027-01-20" }))[1]
  ).toMatchObject({ date: "2027-01-27", short: 30_000, type: "low" });
});
