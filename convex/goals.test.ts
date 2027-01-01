import { afterEach, expect, setSystemTime, test } from "bun:test";
import { api } from "./_generated/api";
import {
  addBank,
  addCard,
  at,
  balanceOf,
  checkSums,
  openApp,
} from "./testing.helpers";

afterEach(() => {
  setSystemTime();
});

async function setup() {
  const app = openApp();
  return { ...app, bank: await app.on("2027-01-10", (ctx) => addBank(ctx)) };
}

const trip = { endDate: "2027-05-09", name: "Trip", target: 400_000 };

test("a goal waits in To do until it catches up or its plan changes", async () => {
  const { bank, go, me } = await setup();
  const id = await me.mutation(api.goals.create, trip);
  const move = (from: typeof id, to: typeof id, amount: number) =>
    me.mutation(api.transactions.save, {
      entry: { amount, date: "2027-01-10", from, kind: "transfer", to },
      requestId: `${amount}`,
    });
  const todo = (today: string) => me.query(api.todo.list, { today });

  await move(bank, id, 70_000);
  expect(await todo("2027-02-09")).toEqual([]);
  // Four months at ₱1,000 each.
  expect(await todo("2027-02-10")).toMatchObject([
    { accountId: id, date: "2027-02-09", short: 30_000, type: "goal" },
  ]);
  await move(bank, id, 30_000);
  expect(await todo("2027-02-10")).toEqual([]);

  // Taking money out counts too.
  await move(id, bank, 20_000);
  expect(await todo("2027-02-10")).toMatchObject([{ short: 20_000 }]);

  // A new name keeps the pace. A new end date starts it again from ₱800.
  go("2027-02-10");
  await me.mutation(api.goals.update, { ...trip, id, name: "Japan" });
  expect(await todo("2027-02-10")).toMatchObject([
    { name: "Japan", short: 20_000 },
  ]);
  await me.mutation(api.goals.update, { ...trip, endDate: "2027-04-09", id });
  expect(await todo("2027-02-10")).toEqual([]);
  expect(await todo("2027-03-10")).toMatchObject([{ short: 160_000 }]);
});

test("money for a goal stays in its account, and is saved once", async () => {
  const { bank, me, run, them } = await setup();
  const saved = { amount: 100_000, from: bank, requestId: "r" };
  const id = await me.mutation(api.goals.create, { ...trip, saved });
  expect(await me.mutation(api.goals.create, { ...trip, saved })).toBe(id);
  await run(async (ctx) => {
    expect(await balanceOf(ctx, id)).toBe(100_000);
    expect(await balanceOf(ctx, bank)).toBe(0);
    await checkSums(ctx);
  });
  // Only the other ₱3,000 is split over the four months.
  expect(await me.query(api.todo.list, { today: "2027-02-10" })).toMatchObject([
    { short: 75_000 },
  ]);

  // Half comes back. What's in the bank can't be taken out to another account.
  const cash = await run(addBank);
  const takeOut = (to: typeof id, amount: number) =>
    me.mutation(api.transactions.save, {
      entry: { amount, date: "2027-01-10", from: id, kind: "transfer", to },
      requestId: `${to} ${amount}`,
    });
  await takeOut(bank, 50_000);
  await expect(takeOut(cash, 1)).rejects.toThrow("more than the goal has");
  const list = await me.query(api.accounts.list, { today: "2027-01-10" });
  expect(list.map(({ held, setAside }) => [setAside, held])).toEqual([
    [50_000, []],
    [0, [{ accountId: bank, amount: 50_000 }]],
    [0, []],
  ]);
  await expect(
    me.mutation(api.accounts.setArchived, { archived: true, id: bank })
  ).rejects.toThrow("out of your goals");

  // Undoing a withdrawal would put money back in a hidden account.
  await takeOut(bank, 49_999);
  await takeOut(bank, 1);
  await me.mutation(api.accounts.setArchived, { archived: true, id: bank });
  // The bank has no row of its own, and searching its name still finds them.
  const found = await me.query(api.transactions.search, { text: "Account" });
  expect(found.map(({ amount }) => amount)).toEqual([
    -1, -49_999, -50_000, 100_000,
  ]);
  await expect(
    me.mutation(api.transactions.remove, { id: at(found, 0)._id })
  ).rejects.toThrow("Restore this account");
  await expect(
    me.mutation(api.transactions.save, {
      entry: {
        amount: 1,
        date: "2027-01-10",
        from: bank,
        kind: "transfer",
        to: id,
      },
      requestId: "late",
    })
  ).rejects.toThrow("Restore this account");

  // The same goal from another form would drop its money without a word.
  await expect(
    me.mutation(api.goals.create, {
      ...trip,
      saved: { ...saved, requestId: "other" },
    })
  ).rejects.toThrow("Trip already exists");
  await expect(
    them.mutation(api.goals.create, { ...trip, saved })
  ).rejects.toThrow("Not found");
  // Debt isn't savings.
  await expect(
    me.mutation(api.goals.create, {
      ...trip,
      name: "House",
      saved: { ...saved, from: await run(addCard), requestId: "card" },
    })
  ).rejects.toThrow("cash or debit");
});

test("open goals have different names, and only their owner can change them", async () => {
  const { bank, them, me } = await setup();
  const id = await me.mutation(api.goals.create, trip);
  // A double tap finds the first one. A different one doesn't replace it.
  expect(await me.mutation(api.goals.create, trip)).toBe(id);
  await expect(
    me.mutation(api.goals.create, { ...trip, name: "trip", target: 1 })
  ).rejects.toThrow("Trip already exists");
  await expect(
    them.mutation(api.goals.update, { ...trip, id })
  ).rejects.toThrow("Not found");
  await expect(
    me.mutation(api.goals.update, { ...trip, id: bank })
  ).rejects.toThrow("Choose a goal");
  await expect(
    me.mutation(api.goals.create, { ...trip, endDate: "2027-01-09", name: "A" })
  ).rejects.toThrow("later date");

  // An archived one frees its name, until it comes back.
  await me.mutation(api.accounts.setArchived, { archived: true, id });
  const next = await me.mutation(api.goals.create, trip);
  expect(next).not.toBe(id);
  await expect(
    me.mutation(api.accounts.setArchived, { archived: false, id })
  ).rejects.toThrow("already exists");
  await me.mutation(api.goals.update, { ...trip, id: next, name: "Japan" });
  await me.mutation(api.accounts.setArchived, { archived: false, id });
  await expect(
    me.mutation(api.goals.update, { ...trip, id: next, name: "TRIP" })
  ).rejects.toThrow("Trip already exists");
  // The older app renames a goal as an account.
  await expect(
    me.mutation(api.accounts.update, { id, name: "japan" })
  ).rejects.toThrow("Japan already exists");
});
