import { afterEach, expect, setSystemTime, test } from "bun:test";
import { convexTest } from "convex-test";
import { withBalances } from "../shared/accounts";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { record, remove } from "./ledger";
import schema from "./schema";
import {
  addCategory,
  addInstallment,
  checkSums,
  idOf,
} from "./testing.helpers";

const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./accounts.ts": () => import("./accounts"),
};

afterEach(() => {
  setSystemTime();
});

// "me" owns the helpers' records.
function setup(date: string) {
  const t = convexTest(schema, modules);
  let day = date;
  const go = (to: string) => {
    day = to;
    setSystemTime(new Date(`${to}T04:00:00Z`));
  };
  go(date);
  const me = t.withIdentity({ tokenIdentifier: "me" });
  return {
    ben: t.withIdentity({ tokenIdentifier: "ben" }),
    get: async (id: Id<"accounts">) => {
      const all = await me.query(api.accounts.list, { today: day });
      const account = all.find(({ _id }) => _id === id);
      if (!account) {
        throw new Error("No account");
      }
      return account;
    },
    go,
    history: async (id: Id<"accounts">) =>
      (
        await me.query(api.accounts.history, {
          id,
          paginationOpts: { cursor: null, numItems: 50 },
        })
      ).page,
    me,
    run: <T>(step: (ctx: MutationCtx) => Promise<T>) =>
      t.run((ctx) => step(ctx as MutationCtx)),
  };
}

const bank = { balance: 1_000_000, name: " BPI ", type: "debit" } as const;
const card = {
  balance: -300_000,
  dueDay: 15,
  limit: 5_000_000,
  name: "Visa",
  statementDay: 25,
  type: "credit",
} as const;

test("a new account starts at its real balance, once", async () => {
  const { get, me, run } = setup("2027-01-10");
  const args = { account: bank, requestId: "a" };
  const id = await me.mutation(api.accounts.create, args);
  expect(await me.mutation(api.accounts.create, args)).toBe(id);
  expect(await get(id)).toMatchObject({ balance: 1_000_000, name: "BPI" });
  await run(checkSums);
  expect(
    await me.query(api.accounts.list, { today: "2027-01-10" })
  ).toHaveLength(1);

  // A ₱0 account gets an opening adjustment too, so older entries don't move it.
  const cash = await me.mutation(api.accounts.create, {
    account: { balance: 0, name: "Cash", type: "cash" },
    requestId: "b",
  });
  await run(async (ctx) => {
    await record(ctx, "me", "lunch", {
      accountId: cash,
      amount: 20_000,
      categoryId: await addCategory(ctx),
      date: "2027-01-08",
      kind: "spending",
    });
  });
  expect((await get(cash)).balance).toBe(0);
});

test("history shows the balance after each entry, back to the opening one", async () => {
  const { get, go, history, me, run } = setup("2027-01-10");
  const id = await me.mutation(api.accounts.create, {
    account: bank,
    requestId: "a",
  });
  go("2027-01-12");
  await run(async (ctx) => {
    const entry = {
      accountId: id,
      categoryId: await addCategory(ctx),
      kind: "spending",
    } as const;
    await record(ctx, "me", "old", {
      ...entry,
      amount: 5000,
      date: "2027-01-09",
    });
    await record(ctx, "me", "new", {
      ...entry,
      amount: 20_000,
      date: "2027-01-11",
    });
  });
  await me.mutation(api.accounts.adjust, {
    balance: 900_000,
    id,
    note: " Counted ",
    requestId: "c",
  });
  await expect(
    me.mutation(api.accounts.adjust, {
      balance: 0,
      id,
      note: "a".repeat(201),
      requestId: "long",
    })
  ).rejects.toThrow("under 200 characters");
  const { balance, correctedOn, openingId } = await get(id);
  expect(correctedOn).toBe("2027-01-12");
  const rows = withBalances(await history(id), balance, openingId);
  expect(rows).toMatchObject([
    { after: 900_000, note: "Counted", oldBalance: 980_000 },
    { after: 980_000, amount: -20_000 },
    { after: 1_000_000, kind: "adjustment" },
    { after: undefined, amount: -5000 },
  ]);
});

test("nobody can read or change another person's account", async () => {
  const { ben, get, me } = setup("2027-01-10");
  const id = await me.mutation(api.accounts.create, {
    account: card,
    requestId: "a",
  });
  const { balance: _, name, type: __, ...fields } = card;
  const steps = [
    ben.query(api.accounts.history, {
      id,
      paginationOpts: { cursor: null, numItems: 5 },
    }),
    ben.mutation(api.accounts.update, { card: fields, id, name }),
    ben.mutation(api.accounts.adjust, { balance: 0, id, requestId: "b" }),
    ben.mutation(api.accounts.setStatement, {
      balance: 0,
      closedOn: "2026-12-25",
      id,
    }),
    ben.mutation(api.accounts.setArchived, { archived: true, id }),
    ben.mutation(api.accounts.remove, { id }),
  ];
  for (const result of await Promise.allSettled(steps)) {
    expect(result).toMatchObject({ reason: { data: "Not found" } });
  }
  expect(await ben.query(api.accounts.list, { today: "2027-01-10" })).toEqual(
    []
  );
  expect(await get(id)).toMatchObject({ archived: false, balance: -300_000 });
});

test("a new card asks for its last statement, then estimates the next one", async () => {
  const { get, go, me } = setup("2027-01-10");
  const id = await me.mutation(api.accounts.create, {
    account: card,
    requestId: "a",
  });
  expect((await get(id)).card).toMatchObject({
    ask: true,
    available: 4_700_000,
    closedOn: "2026-12-25",
    dueOn: "2027-01-15",
  });
  const statement = { closedOn: "2026-12-25", id };
  await expect(
    me.mutation(api.accounts.setStatement, {
      ...statement,
      balance: 100,
      minimum: 200,
    })
  ).rejects.toThrow("minimum");
  await me.mutation(api.accounts.setStatement, {
    ...statement,
    balance: 250_000,
    minimum: 85_000,
  });
  expect((await get(id)).card).toMatchObject({
    ask: false,
    full: 250_000,
    minimum: 85_000,
  });

  // The next statement closes: last month's figures no longer count.
  go("2027-01-26");
  expect((await get(id)).card).toMatchObject({
    ask: false,
    closedOn: "2027-01-25",
    full: 300_000,
    minimum: 0,
  });
  await expect(
    me.mutation(api.accounts.setStatement, { ...statement, balance: 1 })
  ).rejects.toThrow("newer statement");
});

test("a card with nothing owed doesn't ask for a statement", async () => {
  const { get, me } = setup("2027-01-10");
  const id = await me.mutation(api.accounts.create, {
    account: { ...card, balance: 0 },
    requestId: "a",
  });
  expect((await get(id)).card).toMatchObject({ ask: false, full: 0 });
});

test("only an empty account that nothing posts to can be archived", async () => {
  const { get, me, run } = setup("2027-01-10");
  const id = await me.mutation(api.accounts.create, {
    account: card,
    requestId: "a",
  });
  const archive = () =>
    me.mutation(api.accounts.setArchived, { archived: true, id });
  await expect(archive()).rejects.toThrow("₱0");
  await me.mutation(api.accounts.adjust, { balance: 0, id, requestId: "b" });
  const item = await run(async (ctx) =>
    addInstallment(ctx, id, await addCategory(ctx), {
      amount: 100,
      count: 2,
      startDate: "2027-02-01",
      total: 200,
    })
  );
  await expect(archive()).rejects.toThrow("recurring");
  await run((ctx) =>
    ctx.db.patch("recurring", item, {
      installment: { count: 2, left: 0, unbilled: 0 },
    })
  );
  await archive();
  expect((await get(id)).archived).toBe(true);
  expect(await run((ctx) => ctx.db.get("recurring", item))).not.toHaveProperty(
    "nextDate"
  );
  // Hidden money can't change.
  await expect(
    me.mutation(api.accounts.adjust, { balance: 1, id, requestId: "c" })
  ).rejects.toThrow("Restore");
  await me.mutation(api.accounts.setArchived, { archived: false, id });
  await run(async (ctx) => remove(ctx, "me", await idOf(ctx, "b")));
  expect((await get(id)).balance).toBe(-300_000);
});

test("an account can't be deleted while a recurring item shows it", async () => {
  const { me, run } = setup("2027-01-10");
  const id = await me.mutation(api.accounts.create, {
    account: bank,
    requestId: "a",
  });
  const item = await run(async (ctx) =>
    addInstallment(ctx, id, await addCategory(ctx), {
      amount: 100,
      count: 2,
      startDate: "2027-02-01",
      total: 200,
    })
  );
  // A stopped one still shows its account.
  await run((ctx) => ctx.db.patch("recurring", item, { nextDate: undefined }));
  await expect(me.mutation(api.accounts.remove, { id })).rejects.toThrow(
    "recurring"
  );
});

test("a picked color stays when an older app renames the account", async () => {
  const { get, me } = setup("2027-01-10");
  const id = await me.mutation(api.accounts.create, {
    account: bank,
    requestId: "a",
  });
  await me.mutation(api.accounts.update, { color: 7, id, name: "BPI" });
  await me.mutation(api.accounts.update, { id, name: "BPI Savings" });
  expect(await get(id)).toMatchObject({ color: 7, name: "BPI Savings" });
  await expect(
    me.mutation(api.accounts.update, { color: 12, id, name: "BPI" })
  ).rejects.toThrow("Choose a color");
});
