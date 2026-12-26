import { afterEach, expect, setSystemTime, test } from "bun:test";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  addBank,
  addCategory,
  balanceOf,
  checkSums,
  idOf,
  openApp,
} from "./testing.helpers";

afterEach(() => {
  setSystemTime();
});

const months = ["2027-01-15", "2027-02-15", "2027-03-15"];
const schedule = months.map((date) => ({ amount: 200_000, date }));

async function setup() {
  const app = openApp();
  const ids = await app.on("2026-12-15", async (ctx) => ({
    bad: await addCategory(ctx, { name: "Bad debt" }),
    bank: await addBank(ctx),
    interest: await addCategory(ctx, { kind: "income" }),
  }));
  // Two late payments, then one to come. In whatever order the form sends.
  const loan = {
    accountId: ids.bank,
    amount: 600_000,
    date: "2026-12-15",
    note: " Laptop ",
    person: " Ana ",
    schedule: schedule.toReversed(),
  };
  const make = (way: "borrowed" | "lent", requestId: string) =>
    app.me.mutation(api.loans.create, { ...loan, direction: way, requestId });
  const balances = (...all: Id<"accounts">[]) =>
    app.run(async (ctx) => {
      await checkSums(ctx);
      return await Promise.all(all.map((id) => balanceOf(ctx, id)));
    });
  const due = async (today: string) =>
    (await app.me.query(api.todo.list, { today })).filter(
      ({ type }) => type === "loan"
    );
  return { ...app, ...ids, balances, due, loan, make };
}

test("a loan is paid in parts, with interest, and the rest given up", async () => {
  const { bad, balances, bank, due, go, interest, make, me } = await setup();
  const id = await make("lent", "ana");
  // A retry finds the first one.
  expect(await make("lent", "ana")).toBe(id);
  expect(await balances(bank, id)).toEqual([-600_000, 600_000]);
  expect(await due("2027-01-07")).toEqual([]);
  expect(await due("2027-01-08")).toMatchObject([
    { amount: 200_000, date: "2027-01-15", lent: true, name: "Ana" },
  ]);

  // Ana pays ₱1,300, and ₱100 of it is interest.
  go("2027-01-20");
  const part = {
    accountId: bank,
    amount: 130_000,
    categoryId: interest,
    date: "2027-01-20",
    id,
    interest: 10_000,
    requestId: "part",
  };
  await expect(
    me.mutation(api.loans.pay, { ...part, interest: 130_001 })
  ).rejects.toThrow("more than the payment");
  await me.mutation(api.loans.pay, part);
  await me.mutation(api.loans.pay, part);
  expect(await balances(bank, id)).toEqual([-470_000, 480_000]);
  expect(await due("2027-01-20")).toMatchObject([
    { amount: 80_000, date: "2027-01-15" },
  ]);
  // The oldest date stays first, with everything that's late.
  expect(await due("2027-02-16")).toMatchObject([
    { amount: 280_000, date: "2027-01-15" },
  ]);

  // Only interest. A retry can't add the rest as a payment.
  const fee = { ...part, amount: 5000, interest: 5000, requestId: "fee" };
  await me.mutation(api.loans.pay, fee);
  await me.mutation(api.loans.pay, { ...fee, amount: 9000 });
  expect(await balances(bank, id)).toEqual([-465_000, 480_000]);

  const off = {
    amount: 480_001,
    categoryId: bad,
    date: "2027-01-20",
    id,
    requestId: "off",
  };
  await expect(me.mutation(api.loans.writeOff, off)).rejects.toThrow(
    "more than the loan"
  );
  await me.mutation(api.loans.writeOff, { ...off, amount: 480_000 });
  expect(await balances(bank, id)).toEqual([-465_000, 0]);
  expect(await due("2027-02-16")).toEqual([]);

  const log = await me.query(api.loans.log, { id });
  expect(log.map(({ amount, kind }) => [kind, amount])).toEqual([
    ["spending", -480_000],
    ["income", 5000],
    ["income", 10_000],
    ["transfer", -120_000],
    ["transfer", 600_000],
  ]);
});

test("a payment takes its interest with it when it's deleted", async () => {
  const { bad, balances, bank, go, make, me, run } = await setup();
  const id = await make("borrowed", "ben");
  expect(await make("borrowed", "ben")).toBe(id);
  go("2027-01-20");
  await me.mutation(api.loans.pay, {
    accountId: bank,
    amount: 130_000,
    categoryId: bad,
    date: "2027-01-20",
    id,
    interest: 10_000,
    requestId: "part",
  });
  expect(await balances(bank, id)).toEqual([470_000, -480_000]);
  const start = await run((ctx) => idOf(ctx, "ben"));
  await expect(
    me.mutation(api.transactions.remove, { id: start })
  ).rejects.toThrow("payments first");
  // It can't leave the loan, or the interest would stay behind.
  const part = await run((ctx) => idOf(ctx, "part"));
  await expect(
    me.mutation(api.transactions.update, {
      entry: {
        amount: 120_000,
        date: "2027-01-20",
        from: bank,
        kind: "transfer",
        to: await run((ctx) => addBank(ctx)),
      },
      id: part,
    })
  ).rejects.toThrow("from the loan instead");
  await me.mutation(api.transactions.remove, { id: part });
  expect(await balances(bank, id)).toEqual([600_000, -600_000]);
});

test("editing a loan keeps its amount, schedule, and payments in step", async () => {
  const { balances, bank, go, loan, make, me, them } = await setup();
  const id = await make("lent", "ana");
  go("2027-01-20");
  await me.mutation(api.loans.pay, {
    accountId: bank,
    amount: 250_000,
    date: "2027-01-20",
    id,
    interest: 0,
    requestId: "part",
  });
  const next = {
    ...loan,
    amount: 400_000,
    id,
    person: "Ana Cruz",
    schedule: schedule.slice(1),
  };
  await expect(them.mutation(api.loans.update, next)).rejects.toThrow(
    "Not found"
  );
  await expect(
    me.mutation(api.loans.update, { ...next, schedule })
  ).rejects.toThrow("add up");
  await expect(
    me.mutation(api.loans.update, { ...next, date: "2027-02-16" })
  ).rejects.toThrow("before the loan");
  await expect(
    me.mutation(api.loans.update, { ...next, amount: 200_000, schedule: [] })
  ).rejects.toThrow("more than the loan");
  expect(await balances(bank, id)).toEqual([-350_000, 350_000]);
  await me.mutation(api.loans.update, next);
  expect(await balances(bank, id)).toEqual([-150_000, 150_000]);
  expect(
    (await me.query(api.accounts.list, { today: "2027-01-20" })).find(
      ({ _id }) => _id === id
    )
  ).toMatchObject({
    name: "Ana Cruz",
    note: "Laptop",
    person: "Ana Cruz",
    start: { amount: 400_000, date: "2026-12-15" },
  });
});

test("nobody can read, pay, or lend with another person's records", async () => {
  const { bad, bank, loan, make, run, them } = await setup();
  const id = await make("lent", "ana");
  const theirs = await run((ctx) => addBank(ctx, "them"));
  const entry = { amount: 100, date: "2026-12-15", id, requestId: "r" };
  const { loans } = api;
  await expect(them.query(loans.log, { id })).rejects.toThrow("Not found");
  await expect(
    them.mutation(loans.pay, { ...entry, accountId: theirs, interest: 0 })
  ).rejects.toThrow("Not found");
  await expect(
    them.mutation(loans.writeOff, { ...entry, categoryId: bad })
  ).rejects.toThrow("Not found");
  await expect(
    them.mutation(loans.create, {
      ...loan,
      accountId: bank,
      direction: "lent",
      requestId: "r",
    })
  ).rejects.toThrow("Not found");
});

test("one transfer can't settle two loans", async () => {
  const { balances, make, me } = await setup();
  const ana = await make("lent", "ana");
  const ben = await make("borrowed", "ben");
  await expect(
    me.mutation(api.transactions.save, {
      entry: {
        amount: 100,
        date: "2026-12-15",
        from: ana,
        kind: "transfer",
        to: ben,
      },
      requestId: "both",
    })
  ).rejects.toThrow("account the money used");
  expect(await balances(ana, ben)).toEqual([600_000, -600_000]);
});
