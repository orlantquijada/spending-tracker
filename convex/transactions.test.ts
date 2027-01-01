import { afterEach, expect, setSystemTime, test } from "bun:test";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { Entry } from "./ledger";
import { record } from "./ledger";
import {
  addBank,
  addCard,
  addCategory,
  balanceOf,
  base,
  checkSums,
  idOf,
  openApp,
} from "./testing.helpers";

afterEach(() => {
  setSystemTime();
});

// "me" owns the helpers' records.
async function setup() {
  const { me, on, run, them: ben } = openApp();
  const ids = await on("2027-01-10", async (ctx) => ({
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
  return { ...ids, ben, lunch, me, on, run };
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
    await addBank(ctx, "them"),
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
    await record(ctx, "them", "them", {
      ...lunch,
      accountId: theirs,
      categoryId: await addCategory(ctx, { userId: "them" }),
      date: "2026-12-15",
    });
  });
  const sums = await me.query(api.transactions.summary, { month: "2026-12" });
  // In any order.
  expect(new Set(sums)).toEqual(
    new Set([
      { accountId: bank, amount: 120, categoryId: food, kind: "spending" },
      { accountId: bank, amount: 25_000, categoryId: pay, kind: "income" },
      { accountId: card, amount: 3, categoryId: food, kind: "spending" },
    ])
  );
  // The export reads them all, but not Ben's.
  const { page } = await me.query(api.transactions.page, {
    paginationOpts: { cursor: null, numItems: 50 },
  });
  expect(page.map(({ amount, date }) => `${date} ${amount}`)).toEqual([
    "2026-11-30 -25000",
    "2026-12-01 -100",
    "2026-12-15 25000",
    "2026-12-15 -5",
    "2026-12-15 5",
    "2026-12-31 -20",
    "2026-12-31 -3",
    "2027-01-01 -25000",
  ]);
});

test("search finds notes, categories, and accounts, but only your own", async () => {
  const { bank, ben, food, lunch, me, run } = await setup();
  const [gcash, taho, theirs] = await run(async (ctx) => [
    await ctx.db.insert("accounts", { ...base, name: "GCash", type: "debit" }),
    await addCategory(ctx, { name: "Street food", parentId: food }),
    await addBank(ctx, "them"),
  ]);
  const entries: Record<string, Entry> = {
    moved: {
      amount: 5,
      date: "2026-05-01",
      from: bank,
      kind: "transfer",
      to: gcash,
    },
    noted: {
      ...lunch,
      date: "2026-06-01",
      note: "Taho by the street",
      subcategoryId: taho,
    },
    plain: lunch,
    sub: { ...lunch, date: "2026-07-01", subcategoryId: taho },
  };
  await run(async (ctx) => {
    for (const [name, entry] of Object.entries(entries)) {
      // biome-ignore lint/performance/noAwaitInLoops: one ledger write at a time.
      await record(ctx, "me", name, entry);
    }
    await record(ctx, "them", "them", {
      ...lunch,
      accountId: theirs,
      categoryId: await addCategory(ctx, { userId: "them" }),
      note: "Taho",
    });
  });
  const find = async (text: string) =>
    (await me.query(api.transactions.search, { text })).map(
      ({ requestId }) => requestId
    );
  expect(await find("taho")).toEqual(["noted"]);
  // One of them matches twice, and still shows once.
  expect(await find("STREET")).toEqual(["sub", "noted"]);
  expect(await find("gcash")).toEqual(["moved", "moved"]);
  expect(await find("  ")).toEqual([]);
  expect(await ben.query(api.transactions.search, { text: "street" })).toEqual(
    []
  );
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
});

test("recent entries are your own, newest first, without automatic ones", async () => {
  const { bank, ben, food, lunch, me, run } = await setup();
  const card = await run((ctx) => addCard(ctx));
  await me.mutation(api.transactions.save, { entry: lunch, requestId: "a" });
  await me.mutation(api.transactions.save, {
    entry: { ...lunch, accountId: card, date: "2027-01-10" },
    requestId: "b",
  });
  await run(async (ctx) => {
    const id = await ctx.db.insert("recurring", {
      accountId: bank,
      amount: 100,
      auto: true,
      categoryId: food,
      every: { count: 1, unit: "month" },
      name: "Netflix",
      startDate: "2027-01-10",
      userId: "me",
    });
    await record(ctx, "me", "auto", lunch, { dueDate: "2027-01-10", id });
  });
  const accounts = async (who: typeof me) =>
    (await who.query(api.transactions.recent)).map((row) => row.accountId);
  expect(await accounts(me)).toEqual([card, bank]);
  expect(await accounts(ben)).toEqual([]);
});

test("a transfer's fee is spending that follows the transfer", async () => {
  const { bank, me, on } = await setup();
  const [gcash, loan] = await on("2027-01-10", async (ctx) => [
    await ctx.db.insert("accounts", { ...base, name: "GCash", type: "debit" }),
    await ctx.db.insert("accounts", {
      ...base,
      direction: "lent",
      person: "Ana",
      schedule: [],
      type: "loan",
    }),
  ]);
  const balances = () =>
    on("2027-01-10", async (ctx) => {
      await checkSums(ctx);
      return [await balanceOf(ctx, gcash), await balanceOf(ctx, bank)];
    });
  const rows = () =>
    on("2027-01-10", (ctx) => ctx.db.query("transactions").collect());
  const transfer = {
    amount: 100_000,
    date: "2027-01-09",
    from: gcash,
    kind: "transfer",
    to: bank,
  } as const;
  const save = (fee: number, requestId = "a") =>
    me.mutation(api.transactions.save, {
      entry: { ...transfer, fee },
      requestId,
    });
  await save(1500);
  expect(await balances()).toEqual([-101_500, 100_000]);
  // Fees say nothing about which account someone usually uses.
  expect(await me.query(api.transactions.recent)).toEqual([]);

  // The row of the account that received it finds the fee too.
  const received = (await rows()).find((row) => row.accountId === bank);
  const id = received?._id as Id<"transactions">;
  const update = (fields: object) =>
    me.mutation(api.transactions.update, {
      entry: { ...transfer, ...fields },
      id,
    });
  const savedFee = async () => {
    const row = await me.query(api.transactions.get, { id });
    return row && "fee" in row ? row.fee : undefined;
  };
  expect(await savedFee()).toBe(1500);

  // An older app sends no fee, so it stays, on the transfer's new source.
  await update({ date: "2027-01-08", from: bank, to: gcash });
  expect(await balances()).toEqual([100_000, -101_500]);
  expect((await rows()).map(({ date }) => date)).toEqual([
    "2027-01-08",
    "2027-01-08",
    "2027-01-08",
  ]);
  await expect(update({ to: loan })).rejects.toThrow("have a fee");

  await update({ fee: 2000 });
  expect(await balances()).toEqual([-102_000, 100_000]);
  await update({ fee: 0 });
  expect(await savedFee()).toBeUndefined();
  await update({ fee: 1500 });
  expect(await balances()).toEqual([-101_500, 100_000]);

  // A retry doesn't bring back a fee that was deleted by itself.
  const spent = (await rows()).find((row) => row.kind === "spending");
  await me.mutation(api.transactions.remove, {
    id: spent?._id as Id<"transactions">,
  });
  await save(1500);
  expect(await balances()).toEqual([-100_000, 100_000]);

  await update({ fee: 1500 });
  await me.mutation(api.transactions.remove, { id });
  expect(await rows()).toEqual([]);
  expect(await balances()).toEqual([0, 0]);
});

test("the last fee for each pair is remembered, but not from an old note", async () => {
  const { bank, me, on } = await setup();
  const gcash = await on("2027-01-10", (ctx) =>
    ctx.db.insert("accounts", { ...base, name: "GCash", type: "debit" })
  );
  const transfer = {
    amount: 100_000,
    date: "2027-01-10",
    from: gcash,
    kind: "transfer",
    to: bank,
  } as const;
  const save = (requestId: string, fee?: number) =>
    me.mutation(api.transactions.save, {
      entry: { ...transfer, fee },
      requestId,
    });
  const update = async (requestId: string, fee: number) =>
    me.mutation(api.transactions.update, {
      entry: { ...transfer, fee, note: "Rent" },
      id: await on("2027-01-10", (ctx) => idOf(ctx, requestId)),
    });
  const last = async () =>
    (await me.query(api.accounts.list, { today: "2027-01-10" })).map(
      ({ lastFees }) => lastFees
    );
  await save("a", 1500);
  await save("b", 2500);
  await update("a", 1500);
  await save("old app");
  expect(await last()).toEqual([undefined, { [bank]: 2500 }]);
  await update("b", 2000);
  expect(await last()).toEqual([undefined, { [bank]: 2000 }]);
  await save("c", 0);
  expect(await last()).toEqual([undefined, { [bank]: 0 }]);
});

test("fees keep going to one category after it's renamed and archived", async () => {
  const { bank, me, on } = await setup();
  const { gcash, mine } = await on("2027-01-10", async (ctx) => ({
    gcash: await addBank(ctx),
    mine: await addCategory(ctx, { name: "fees" }),
  }));
  const save = async (requestId: string) => {
    await me.mutation(api.transactions.save, {
      entry: {
        amount: 100,
        date: "2027-01-10",
        fee: 5,
        from: gcash,
        kind: "transfer",
        to: bank,
      },
      requestId,
    });
  };
  await save("a");
  await me.mutation(api.categories.update, {
    color: 0,
    id: mine,
    name: "Bank charges",
  });
  await me.mutation(api.categories.setArchived, { archived: true, id: mine });
  await save("b");
  const sums = await me.query(api.transactions.summary, { month: "2027-01" });
  expect(sums).toEqual([
    { accountId: gcash, amount: 10, categoryId: mine, kind: "spending" },
  ]);
});

test("a balance that already includes a transfer includes its fee", async () => {
  const { bank, me, on } = await setup();
  const gcash = await me.mutation(api.accounts.create, {
    account: { balance: 50_000, name: "GCash", type: "debit" },
    requestId: "gcash",
  });
  const save = (requestId: string, counted: (typeof gcash)[]) =>
    me.mutation(api.transactions.save, {
      entry: {
        amount: 10_000,
        counted,
        date: "2027-01-10",
        fee: 1500,
        from: gcash,
        kind: "transfer",
        to: bank,
      },
      requestId,
    });
  const balance = () => on("2027-01-10", (ctx) => balanceOf(ctx, gcash));
  await save("a", [gcash]);
  expect(await balance()).toBe(50_000);
  await save("b", []);
  expect(await balance()).toBe(38_500);
});
