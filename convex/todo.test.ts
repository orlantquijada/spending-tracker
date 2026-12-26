import { afterEach, expect, setSystemTime, test } from "bun:test";
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import { record } from "./ledger";
import schema from "./schema";
import { addBank, addCard, addCategory } from "./testing.helpers";

const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./todo.ts": () => import("./todo"),
};

afterEach(() => {
  setSystemTime();
});

// "me" owns the helpers' records.
function setup() {
  const t = convexTest(schema, modules);
  const list = (user: string, today: string) =>
    t.withIdentity({ tokenIdentifier: user }).query(api.todo.list, { today });
  return {
    list,
    on: <T>(date: string, step: (ctx: MutationCtx) => Promise<T>) => {
      setSystemTime(new Date(`${date}T04:00:00Z`));
      return t.run((ctx) => step(ctx as MutationCtx));
    },
  };
}

test("a card waits from closing until its statement is paid", async () => {
  const { list, on } = setup();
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
