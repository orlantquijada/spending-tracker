import { afterEach, expect, setSystemTime, test } from "bun:test";
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import schema from "./schema";
import { addBank, addCategory } from "./testing.helpers";

const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./accounts.ts": () => import("./accounts"),
  "./goals.ts": () => import("./goals"),
  "./todo.ts": () => import("./todo"),
  "./transactions.ts": () => import("./transactions"),
};

afterEach(() => {
  setSystemTime();
});

const go = (date: string) => setSystemTime(new Date(`${date}T04:00:00Z`));

// "me" owns the helpers' records.
async function setup() {
  go("2027-01-10");
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => ({
    bank: await addBank(ctx as MutationCtx),
    food: await addCategory(ctx as MutationCtx),
  }));
  return {
    ...ids,
    ben: t.withIdentity({ tokenIdentifier: "ben" }),
    me: t.withIdentity({ tokenIdentifier: "me" }),
  };
}

const trip = { endDate: "2027-05-09", name: "Trip", target: 400_000 };

test("a goal waits in To do until it catches up or its plan changes", async () => {
  const { bank, food, me } = await setup();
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

  // Taking money out counts too, but only as a transfer.
  await move(id, bank, 20_000);
  await expect(
    me.mutation(api.transactions.save, {
      entry: {
        accountId: id,
        amount: 1,
        categoryId: food,
        date: "2027-01-10",
        kind: "spending",
      },
      requestId: "spend",
    })
  ).rejects.toThrow("out of the goal first");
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

test("open goals have different names, and only their owner can change them", async () => {
  const { bank, ben, me } = await setup();
  const id = await me.mutation(api.goals.create, trip);
  // A double tap finds the first one. A different one doesn't replace it.
  expect(await me.mutation(api.goals.create, trip)).toBe(id);
  await expect(
    me.mutation(api.goals.create, { ...trip, name: "trip", target: 1 })
  ).rejects.toThrow("Trip already exists");
  await expect(ben.mutation(api.goals.update, { ...trip, id })).rejects.toThrow(
    "Not found"
  );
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
