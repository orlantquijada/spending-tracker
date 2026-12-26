import { expect, test } from "bun:test";
import { convexTest } from "convex-test";
import { lastStatement, loanDue, statementDue } from "../shared/due";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import type { Entry } from "./ledger";
import { adjust, edit, record, remove } from "./ledger";
import { handleDate, postDue } from "./recurring";
import schema from "./schema";

// convex-test finds functions by path; bun has no import.meta.glob.
const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
};

const ME = "me";
const monthly = { count: 1, unit: "month" } as const;

const open = (ctx: MutationCtx, userId = ME) =>
  ctx.db.insert("accounts", {
    archived: false,
    balance: 0,
    name: "Account",
    type: "debit",
    userId,
  });

const addCategory = (ctx: MutationCtx, parentId?: Id<"categories">) =>
  ctx.db.insert("categories", {
    archived: false,
    color: 0,
    kind: "spending",
    name: "Category",
    parentId,
    userId: ME,
  });

const balanceOf = async (ctx: MutationCtx, id: Id<"accounts">) =>
  (await ctx.db.get(id))?.balance;

const history = (ctx: MutationCtx, id: Id<"accounts">) =>
  ctx.db
    .query("transactions")
    .withIndex("by_account_date", (q) => q.eq("accountId", id))
    .collect();

// Runs a test in one transaction, then checks every balance is still the sum
// of its history.
function ledgerTest(name: string, run: (ctx: MutationCtx) => Promise<void>) {
  test(name, () =>
    convexTest(schema, modules).run(async (ctx) => {
      await run(ctx as MutationCtx);
      const accounts = await ctx.db.query("accounts").collect();
      const sums = await Promise.all(
        accounts.map(async ({ _id }) =>
          (await history(ctx as MutationCtx, _id)).reduce(
            (sum, { amount }) => sum + amount,
            0
          )
        )
      );
      expect(accounts.map(({ balance }) => balance)).toEqual(sums);
    })
  );
}

const addCard = (ctx: MutationCtx) =>
  ctx.db.insert("accounts", {
    archived: false,
    balance: 0,
    dueDay: 15,
    limit: 5_000_000,
    name: "Card",
    statementDay: 25,
    type: "credit",
    userId: ME,
  });

ledgerTest(
  "a bill paid by card counts once, and the card is paid later",
  async (ctx) => {
    const [bank, card, categoryId] = [
      await open(ctx),
      await addCard(ctx),
      await addCategory(ctx),
    ];
    await adjust(ctx, ME, "open", {
      accountId: bank,
      balance: 1_000_000,
      today: "2027-01-01",
    });
    const bill = await ctx.db.insert("recurring", {
      accountId: card,
      auto: false,
      categoryId,
      every: monthly,
      kind: "spending",
      name: "Electric",
      nextDate: "2027-01-20",
      startDate: "2027-01-20",
      userId: ME,
    });
    const payment = { accountId: card, amount: 240_000, date: "2027-01-18" };
    await handleDate(ctx, bill, "2027-01-20", payment);
    await handleDate(ctx, bill, "2027-01-20", payment); // tapped on two phones
    expect(await balanceOf(ctx, card)).toBe(-240_000);
    expect((await ctx.db.get(bill))?.nextDate).toBe("2027-02-20");
    // Skipped on one phone, then paid from the other's stale screen.
    await handleDate(ctx, bill, "2027-02-20");
    await handleDate(ctx, bill, "2027-02-20", payment);

    const dates = lastStatement({ dueDay: 15, statementDay: 25 }, "2027-01-26");
    expect(dates).toEqual({ closedOn: "2027-01-25", dueOn: "2027-02-15" });
    const pay = (amount: number, date: string) =>
      record(ctx, ME, date, {
        amount,
        date,
        from: bank,
        kind: "transfer",
        to: card,
      });
    const due = async (figures?: { balance?: number; minimum?: number }) =>
      statementDue(
        (await balanceOf(ctx, card)) ?? 0,
        (await history(ctx, card)).filter(({ date }) => date > dates.closedOn),
        figures
      );
    expect(await due()).toEqual({ full: 240_000, minimum: 0 });
    await pay(100_000, "2027-02-01");
    expect(await due({ balance: 250_000, minimum: 50_000 })).toEqual({
      full: 150_000,
      minimum: 0,
    });
    await pay(140_000, "2027-02-10");
    expect(await due()).toEqual({ full: 0, minimum: 0 });

    expect(await balanceOf(ctx, card)).toBe(0);
    expect(await balanceOf(ctx, bank)).toBe(760_000);
    // Home's read: the payments aren't spending.
    const rows = await ctx.db
      .query("transactions")
      .withIndex("by_user_date", (q) => q.eq("userId", ME))
      .collect();
    const spending = rows.filter(({ kind }) => kind === "spending");
    expect(spending.map(({ amount }) => amount)).toEqual([-240_000]);
  }
);

ledgerTest(
  "an installment posts each date once, late or deleted, to the last centavo",
  async (ctx) => {
    const [card, categoryId] = [await addCard(ctx), await addCategory(ctx)];
    const add = (
      amount: number,
      count: number,
      total: number,
      startDate: string
    ) =>
      ctx.db.insert("recurring", {
        accountId: card,
        amount,
        auto: true,
        categoryId,
        every: monthly,
        installment: { count, left: count, unbilled: total },
        kind: "spending",
        name: "Installment",
        nextDate: startDate,
        startDate,
        userId: ME,
      });
    const laptop = await add(100_000, 12, 1_200_000, "2027-01-31");
    await postDue(ctx, laptop, "2027-01-30");
    expect(await history(ctx, card)).toHaveLength(0);
    // The job was down for two months.
    await postDue(ctx, laptop, "2027-03-31");
    await postDue(ctx, laptop, "2027-03-31");
    const posted = await history(ctx, card);
    expect(posted.map(({ date }) => date)).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
    ]);
    expect(await balanceOf(ctx, card)).toBe(-300_000);
    expect(await ctx.db.get(laptop)).toMatchObject({
      installment: { count: 12, left: 9, unbilled: 900_000 },
      nextDate: "2027-04-30",
    });
    // Neither a delete nor an edit to the rule touches what's posted.
    await remove(ctx, ME, posted[1]._id);
    await ctx.db.patch(laptop, { amount: 90_000 });
    await postDue(ctx, laptop, "2027-04-01");
    expect(await balanceOf(ctx, card)).toBe(-200_000);

    // ₱100.00 over 3 ends on ₱33.34, then stops.
    const uneven = await add(3333, 3, 10_000, "2027-05-01");
    await postDue(ctx, uneven, "2028-01-01");
    expect(await balanceOf(ctx, card)).toBe(-210_000);
    expect((await ctx.db.get(uneven))?.nextDate).toBeUndefined();
  }
);

ledgerTest(
  "a loan keeps the unpaid part due, and interest isn't repayment",
  async (ctx) => {
    const [bank, categoryId] = [await open(ctx), await addCategory(ctx)];
    const schedule = ["01", "02", "03", "04", "05"].map((month) => ({
      amount: 200_000,
      date: `2027-${month}-15`,
    }));
    const loan = await ctx.db.insert("accounts", {
      archived: false,
      balance: 0,
      direction: "lent",
      name: "Ana",
      person: "Ana",
      schedule,
      type: "loan",
      userId: ME,
    });
    const move = (id: string, amount: number, date: string, lend = false) =>
      record(ctx, ME, id, {
        amount,
        date,
        from: lend ? bank : loan,
        kind: "transfer",
        to: lend ? loan : bank,
      });
    const due = async (day: string) =>
      loanDue((await balanceOf(ctx, loan)) ?? 0, schedule, day);
    await move("lend", 1_000_000, "2026-12-15", true);
    expect(await due("2027-01-14")).toBe(0);
    await move("jan", 200_000, "2027-01-15");
    expect(await due("2027-01-15")).toBe(0);
    await move("feb", 120_000, "2027-02-15");
    expect(await balanceOf(ctx, loan)).toBe(680_000);
    expect(await due("2027-02-15")).toBe(80_000);
    expect(await due("2027-03-15")).toBe(280_000);
    // An extra payment clears the shortfall, then part of March.
    await move("extra", 100_000, "2027-02-20");
    expect(await due("2027-03-15")).toBe(180_000);
    // Giving up on the rest is spending, not a payment.
    await record(ctx, ME, "write-off", {
      accountId: loan,
      amount: 580_000,
      categoryId,
      date: "2027-03-20",
      kind: "spending",
    });
    expect(await due("2027-12-31")).toBe(0);
    expect(await balanceOf(ctx, bank)).toBe(-580_000);
  }
);

ledgerTest(
  "balances survive edits, deletes, and backdating around an adjustment",
  async (ctx) => {
    const [cash, bank, other] = [
      await open(ctx),
      await open(ctx),
      await open(ctx),
    ];
    const categoryId = await addCategory(ctx);
    const spend = (amount: number, date: string): Entry => ({
      accountId: cash,
      amount,
      categoryId,
      date,
      kind: "spending",
    });
    const find = async (requestId: string) => {
      const row = await ctx.db
        .query("transactions")
        .withIndex("by_user_request", (q) =>
          q.eq("userId", ME).eq("requestId", requestId)
        )
        .first();
      if (!row) {
        throw new Error(`No ${requestId}`);
      }
      return row._id;
    };
    await record(ctx, ME, "lunch", spend(20_000, "2027-01-05"));
    await adjust(ctx, ME, "count", {
      accountId: cash,
      balance: 400_000,
      today: "2027-01-10",
    });

    // The wallet was counted on the 10th, so older entries can't change it.
    await record(ctx, ME, "forgot", spend(15_000, "2027-01-08"));
    await edit(ctx, ME, await find("lunch"), spend(25_000, "2027-01-05"));
    expect(await balanceOf(ctx, cash)).toBe(400_000);
    // Newer ones do, and moving one across the count moves its effect.
    await record(ctx, ME, "snack", spend(5000, "2027-01-10"));
    expect(await balanceOf(ctx, cash)).toBe(395_000);
    await edit(ctx, ME, await find("forgot"), spend(15_000, "2027-01-12"));
    expect(await balanceOf(ctx, cash)).toBe(380_000);
    await remove(ctx, ME, await find("snack"));
    expect(await balanceOf(ctx, cash)).toBe(385_000);

    // Both sides of a transfer move together, even when an account swaps sides.
    const transfer = {
      amount: 100_000,
      date: "2027-01-11",
      kind: "transfer",
    } as const;
    await record(ctx, ME, "move", { ...transfer, from: cash, to: bank });
    await record(ctx, ME, "move", { ...transfer, from: cash, to: bank }); // a retry
    expect(await balanceOf(ctx, bank)).toBe(100_000);
    await edit(ctx, ME, await find("move"), {
      ...transfer,
      from: bank,
      to: other,
    });
    expect(await balanceOf(ctx, cash)).toBe(385_000);
    expect(await balanceOf(ctx, bank)).toBe(-100_000);
    expect(await balanceOf(ctx, other)).toBe(100_000);
    await remove(ctx, ME, await find("move"));
    expect(await balanceOf(ctx, other)).toBe(0);
  }
);

ledgerTest(
  "entries can't reach another person's records or use the wrong category",
  async (ctx) => {
    const [mine, theirs] = [await open(ctx), await open(ctx, "them")];
    const [food, transport] = [await addCategory(ctx), await addCategory(ctx)];
    const lunch = await addCategory(ctx, food);
    const entry = { amount: 100, date: "2027-01-01" };
    const spending = { ...entry, categoryId: food, kind: "spending" } as const;
    const save = (userId: string, details: Entry) =>
      record(ctx, userId, "r", details);
    await expect(
      save(ME, { ...entry, from: mine, kind: "transfer", to: theirs })
    ).rejects.toThrow("Not found");
    await expect(
      save("them", { ...spending, accountId: theirs })
    ).rejects.toThrow("Not found");
    await expect(
      save(ME, {
        ...spending,
        accountId: mine,
        categoryId: transport,
        subcategoryId: lunch,
      })
    ).rejects.toThrow("Choose a category");
    await expect(
      save(ME, { ...spending, accountId: mine, amount: 0.5 })
    ).rejects.toThrow("greater than zero");
    await save(ME, { ...spending, accountId: mine, subcategoryId: lunch });
    const [row] = await history(ctx, mine);
    await expect(remove(ctx, "them", row._id)).rejects.toThrow("Not found");
  }
);
