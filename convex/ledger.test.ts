import { afterEach, expect, setSystemTime, test } from "bun:test";
import { convexTest } from "convex-test";
import {
  availableCredit,
  lastStatement,
  loanDue,
  statementDue,
} from "../shared/due";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import type { Entry } from "./ledger";
import { adjust, checkLoans, edit, record, remove } from "./ledger";
import { handleDate, postNext } from "./recurring";
import schema from "./schema";

// convex-test finds functions by path; bun has no import.meta.glob.
const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
};

const ME = "me";
const every = { count: 1, unit: "month" } as const;

afterEach(() => {
  setSystemTime();
});

const history = (ctx: MutationCtx, id: Id<"accounts">) =>
  ctx.db
    .query("transactions")
    .withIndex("by_account_date", (q) => q.eq("accountId", id))
    .collect();

const balanceOf = async (ctx: MutationCtx, id: Id<"accounts">) =>
  (await ctx.db.get("accounts", id))?.balance ?? Number.NaN;

const idOf = async (ctx: MutationCtx, requestId: string) => {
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

type On = <T>(
  date: string,
  step: (ctx: MutationCtx) => Promise<T>
) => Promise<T>;

// `on` runs a step as one transaction at noon in Manila on that date. The test
// ends by checking that every balance is still the sum of its history.
function ledgerTest(name: string, run: (on: On) => Promise<void>) {
  test(name, async () => {
    const t = convexTest(schema, modules);
    const on: On = (date, step) => {
      setSystemTime(new Date(`${date}T04:00:00Z`));
      return t.run((ctx) => step(ctx as MutationCtx));
    };
    await run(on);
    await on("2030-01-01", async (ctx) => {
      const accounts = await ctx.db.query("accounts").collect();
      const sums = await Promise.all(
        accounts.map(async ({ _id }) =>
          (await history(ctx, _id)).reduce((sum, row) => sum + row.amount, 0)
        )
      );
      expect(accounts.map(({ balance }) => balance)).toEqual(sums);
    });
  });
}

const base = { archived: false, balance: 0, name: "Account", userId: ME };

const addBank = (ctx: MutationCtx, userId = ME) =>
  ctx.db.insert("accounts", { ...base, type: "debit", userId });

const addCard = (ctx: MutationCtx) =>
  ctx.db.insert("accounts", {
    ...base,
    dueDay: 15,
    limit: 5_000_000,
    statementDay: 25,
    type: "credit",
  });

const addCategory = (
  ctx: MutationCtx,
  fields: Partial<Doc<"categories">> = {}
) =>
  ctx.db.insert("categories", {
    archived: false,
    color: 0,
    kind: "spending",
    name: "Category",
    userId: ME,
    ...fields,
  });

const addInstallment = (
  ctx: MutationCtx,
  accountId: Id<"accounts">,
  categoryId: Id<"categories">,
  {
    amount,
    auto = true,
    count,
    startDate,
    total,
  }: {
    amount: number;
    auto?: boolean;
    count: number;
    startDate: string;
    total: number;
  }
) =>
  ctx.db.insert("recurring", {
    accountId,
    amount,
    auto,
    categoryId,
    every,
    installment: { count, left: count, unbilled: total },
    name: "Installment",
    nextDate: startDate,
    startDate,
    userId: ME,
  });

/** What the hourly job does: one date at a time until none are due. */
async function runJob(ctx: MutationCtx, id: Id<"recurring">) {
  if (await postNext(ctx, id)) {
    await runJob(ctx, id);
  }
}

ledgerTest(
  "a bill paid by card counts once, and the card is paid later",
  async (on) => {
    const { bank, bill, card } = await on("2027-01-01", async (ctx) => {
      const accountId = await addCard(ctx);
      const ids = {
        bank: await addBank(ctx),
        bill: await ctx.db.insert("recurring", {
          accountId,
          auto: false,
          categoryId: await addCategory(ctx),
          every,
          name: "Electric",
          nextDate: "2027-01-20",
          startDate: "2027-01-20",
          userId: ME,
        }),
        card: accountId,
      };
      await adjust(ctx, ME, "open", ids.bank, 1_000_000);
      return ids;
    });
    const payment = { accountId: card, amount: 240_000, date: "2027-01-18" };
    await on("2027-01-18", async (ctx) => {
      await handleDate(ctx, ME, bill, "2027-01-20", payment);
      await handleDate(ctx, ME, bill, "2027-01-20", payment); // on two phones
      expect((await ctx.db.get("recurring", bill))?.nextDate).toBe(
        "2027-02-20"
      );
      // Skipped on one phone, then paid from the other's stale screen.
      await handleDate(ctx, ME, bill, "2027-02-20");
      await handleDate(ctx, ME, bill, "2027-02-20", payment);
      expect(await balanceOf(ctx, card)).toBe(-240_000);
    });

    const { closedOn } = lastStatement(
      { dueDay: 15, statementDay: 25 },
      "2027-02-10"
    );
    const pay = (ctx: MutationCtx, amount: number, date: string) =>
      record(ctx, ME, date, [
        { amount, date, from: bank, kind: "transfer", to: card },
      ]);
    const due = async (ctx: MutationCtx) =>
      statementDue(
        await balanceOf(ctx, card),
        (await history(ctx, card)).filter(({ date }) => date > closedOn)
      ).full;
    await on("2027-02-10", async (ctx) => {
      expect(await due(ctx)).toBe(240_000);
      await pay(ctx, 100_000, "2027-02-01");
      expect(await due(ctx)).toBe(140_000);
      await pay(ctx, 140_000, "2027-02-10");
      expect(await due(ctx)).toBe(0);
      expect(await balanceOf(ctx, card)).toBe(0);
      expect(await balanceOf(ctx, bank)).toBe(760_000);
      // Home's read: the payments aren't spending.
      const rows = await ctx.db
        .query("transactions")
        .withIndex("by_user_date", (q) => q.eq("userId", ME))
        .collect();
      const spending = rows.filter(({ kind }) => kind === "spending");
      expect(spending.map(({ amount }) => amount)).toEqual([-240_000]);
    });
  }
);

ledgerTest(
  "an installment posts each date once and frees up credit when paid",
  async (on) => {
    const { bank, card, laptop } = await on("2027-01-30", async (ctx) => {
      const accountId = await addCard(ctx);
      return {
        bank: await addBank(ctx),
        card: accountId,
        laptop: await addInstallment(ctx, accountId, await addCategory(ctx), {
          amount: 100_000,
          count: 12,
          startDate: "2027-01-31",
          total: 1_200_000,
        }),
      };
    });
    const available = async (ctx: MutationCtx) => {
      const [account, item] = [
        await ctx.db.get("accounts", card),
        await ctx.db.get("recurring", laptop),
      ];
      return account?.type === "credit" && item
        ? availableCredit(account, [item])
        : Number.NaN;
    };
    await on("2027-01-30", async (ctx) => {
      await runJob(ctx, laptop);
      expect(await history(ctx, card)).toHaveLength(0);
      expect(await available(ctx)).toBe(3_800_000);
    });
    // The job was down for two months, ran twice, then was set back to a date
    // it already posted.
    await on("2027-03-31", async (ctx) => {
      await runJob(ctx, laptop);
      await runJob(ctx, laptop);
      await ctx.db.patch("recurring", laptop, { nextDate: "2027-02-28" });
      await runJob(ctx, laptop);
      const posted = await history(ctx, card);
      expect(posted.map(({ date }) => date)).toEqual([
        "2027-01-31",
        "2027-02-28",
        "2027-03-31",
      ]);
      expect(await available(ctx)).toBe(3_800_000);
      await record(ctx, ME, "pay", [
        {
          amount: 300_000,
          date: "2027-03-31",
          from: bank,
          kind: "transfer",
          to: card,
        },
      ]);
      expect(await available(ctx)).toBe(4_100_000);
    });
    await on("2028-06-01", async (ctx) => {
      await runJob(ctx, laptop);
      expect(await balanceOf(ctx, card)).toBe(-900_000);
      expect(await available(ctx)).toBe(4_100_000);
      // It ended by itself, so there's nothing left to stop.
      expect((await ctx.db.get("recurring", laptop))?.installment?.left).toBe(
        0
      );
      // Deleting a payment never brings it back.
      await remove(ctx, ME, (await history(ctx, card))[0]._id);
      await runJob(ctx, laptop);
      expect(await balanceOf(ctx, card)).toBe(-800_000);
    });
  }
);

ledgerTest("installments bill the exact total", async (on) => {
  const today = "2027-12-31";
  const start = { count: 3, startDate: "2027-01-01", total: 10_000 };
  const { bank, categoryId } = await on(today, async (ctx) => ({
    bank: await addBank(ctx),
    categoryId: await addCategory(ctx),
  }));
  const pay = (
    ctx: MutationCtx,
    item: Id<"recurring">,
    date: string,
    amount: number
  ) => handleDate(ctx, ME, item, date, { accountId: bank, amount, date });
  const fix = async (
    ctx: MutationCtx,
    item: Id<"recurring">,
    date: string,
    amount: number
  ) =>
    edit(ctx, ME, await idOf(ctx, `${item}:${date}`), {
      accountId: bank,
      amount,
      categoryId,
      date,
      kind: "spending",
    });

  const auto = await on(today, async (ctx) => {
    const id = await addInstallment(ctx, bank, categoryId, {
      ...start,
      amount: 3333,
    });
    // A typo, saved or edited in, ends it early. Fixing it brings back the
    // other payments.
    await pay(ctx, id, "2027-01-01", 10_000);
    await runJob(ctx, id);
    await fix(ctx, id, "2027-01-01", 3333);
    await fix(ctx, id, "2027-01-01", 10_000);
    await runJob(ctx, id);
    await fix(ctx, id, "2027-01-01", 3333);
    await runJob(ctx, id);
    const amounts = (await history(ctx, bank)).map(({ amount }) => amount);
    expect(amounts).toEqual([-3333, -3333, -3334]);
    return id;
  });

  await on(today, async (ctx) => {
    // Paid by hand: a short last payment leaves the rest due.
    const manual = await addInstallment(ctx, bank, categoryId, {
      ...start,
      amount: 5000,
      auto: false,
      count: 2,
    });
    await pay(ctx, manual, "2027-01-01", 5000);
    await pay(ctx, manual, "2027-02-01", 5000);
    const ended = await ctx.db.get("recurring", manual);
    expect(ended?.nextDate).toBeUndefined();
    await fix(ctx, manual, "2027-01-01", 4000);
    await fix(ctx, manual, "2027-02-01", 4500);
    expect(await ctx.db.get("recurring", manual)).toMatchObject({
      installment: { count: 2, left: 1, unbilled: 1500 },
      nextDate: "2027-03-01",
    });
    await expect(pay(ctx, manual, "2027-03-01", 1501)).rejects.toThrow(
      "more than"
    );
    await pay(ctx, manual, "2027-03-01", 1500);
    expect(await ctx.db.get("recurring", manual)).toEqual(ended);
    expect(await balanceOf(ctx, bank)).toBe(-20_000);

    // One that was stopped stays stopped.
    await ctx.db.patch("recurring", manual, {
      installment: { count: 2, left: 1, unbilled: 1000 },
    });
    await fix(ctx, manual, "2027-03-01", 1000);
    expect((await ctx.db.get("recurring", manual))?.nextDate).toBeUndefined();
  });

  // It can't open again on an archived account.
  await expect(
    on(today, async (ctx) => {
      const accountId = await addBank(ctx);
      await ctx.db.patch("accounts", accountId, { archived: true });
      await ctx.db.patch("recurring", auto, { accountId });
      await fix(ctx, auto, "2027-01-01", 1000);
    })
  ).rejects.toThrow("Restore this account");
});

ledgerTest(
  "a loan keeps the unpaid part due, and interest isn't repayment",
  async (on) => {
    const schedule = ["01", "02", "03", "04", "05"].map((month) => ({
      amount: 200_000,
      date: `2027-${month}-15`,
    }));
    const today = "2027-03-20";
    const { bank, interest, loan, writeOffs } = await on(
      today,
      async (ctx) => ({
        bank: await addBank(ctx),
        interest: await addCategory(ctx, { kind: "income" }),
        loan: await ctx.db.insert("accounts", {
          ...base,
          direction: "lent",
          person: "Ana",
          schedule,
          type: "loan",
        }),
        writeOffs: await addCategory(ctx),
      })
    );
    const lend = (amount: number, date = "2026-12-15"): Entry => ({
      amount,
      date,
      from: bank,
      kind: "transfer",
      to: loan,
    });
    const repay = (amount: number, date: string): Entry => ({
      amount,
      date,
      from: loan,
      kind: "transfer",
      to: bank,
    });
    const paidInterest = (date: string) =>
      ({
        accountId: bank,
        amount: 10_000,
        categoryId: interest,
        date,
        kind: "income",
      }) as const;

    await on(today, async (ctx) => {
      const due = async (day: string) =>
        loanDue(await balanceOf(ctx, loan), schedule, day);
      await record(ctx, ME, "lend", [lend(1_000_000)]);
      expect(await due("2027-01-14")).toBe(0);
      await record(ctx, ME, "jan", [repay(200_000, "2027-01-15")]);
      expect(await due("2027-01-15")).toBe(0);
      await record(ctx, ME, "feb", [repay(120_000, "2027-02-15")]);
      expect(await balanceOf(ctx, loan)).toBe(680_000);
      expect(await due("2027-02-15")).toBe(80_000);
      expect(await due("2027-03-15")).toBe(280_000);

      // ₱2,900, of which ₱100 is interest. Only ₱2,800 repays the loan.
      await record(
        ctx,
        ME,
        "mar",
        [repay(280_000, "2027-03-15"), paidInterest("2027-03-15")],
        { loanId: loan }
      );
      expect(await due("2027-03-15")).toBe(0);
      expect(await balanceOf(ctx, bank)).toBe(-390_000);
      // They change together, from either one.
      const { _id: mar } = (
        await ctx.db
          .query("transactions")
          .withIndex("by_loan", (q) => q.eq("loanId", loan))
          .collect()
      )[0];
      const payment = repay(270_000, "2027-03-14");
      const alone = paidInterest("2027-03-14");
      await expect(edit(ctx, ME, mar, payment)).rejects.toThrow("add it again");
      await expect(edit(ctx, ME, mar, alone)).rejects.toThrow("add it again");
      await expect(
        edit(ctx, ME, mar, payment, paidInterest("2027-02-28"))
      ).rejects.toThrow("goes with");
      await edit(ctx, ME, mar, payment, alone);
      expect(await balanceOf(ctx, loan)).toBe(410_000);
      expect(await balanceOf(ctx, bank)).toBe(-400_000);
      // Deleting the payment takes its interest too.
      await remove(ctx, ME, mar);
      expect(await balanceOf(ctx, bank)).toBe(-680_000);
      // Only interest this time. The loan's log can still find it.
      await record(ctx, ME, "fee", [paidInterest(today)], { loanId: loan });
      expect(await due("2027-03-15")).toBe(280_000);
      const log = await ctx.db
        .query("transactions")
        .withIndex("by_loan", (q) => q.eq("loanId", loan))
        .collect();
      expect(log.map(({ amount }) => amount)).toEqual([10_000]);
    });

    // From any screen, a loan stays one transfer and what repaid it.
    const refused: ((ctx: MutationCtx) => Promise<unknown>)[] = [
      async (ctx) => remove(ctx, ME, await idOf(ctx, "lend")),
      async (ctx) => edit(ctx, ME, await idOf(ctx, "lend"), lend(1_100_000)),
      async (ctx) =>
        edit(ctx, ME, await idOf(ctx, "lend"), lend(1_000_000, "2027-02-01")),
      (ctx) => record(ctx, ME, "more", [lend(100_000, today)]),
      (ctx) => record(ctx, ME, "over", [repay(680_001, today)]),
      (ctx) => adjust(ctx, ME, "adjust", loan, 0),
      // Interest with no loan, in another account, or saved twice at once.
      (ctx) => record(ctx, ME, "r", [repay(1000, today), paidInterest(today)]),
      async (ctx) => {
        const other = { ...paidInterest(today), accountId: await addBank(ctx) };
        await record(ctx, ME, "r", [repay(1000, today), other], {
          loanId: loan,
        });
      },
      (ctx) =>
        record(ctx, ME, "r", [paidInterest(today), paidInterest(today)], {
          loanId: loan,
        }),
      ...[schedule.slice(1), [...schedule, { amount: 0, date: today }]].map(
        (wrong) => async (ctx: MutationCtx) => {
          await ctx.db.patch("accounts", loan, { schedule: wrong });
          await checkLoans(ctx, [{ accountId: loan }]);
        }
      ),
    ];
    for (const step of refused) {
      // biome-ignore lint/performance/noAwaitInLoops: each is one transaction.
      await expect(on(today, step)).rejects.toThrow();
    }

    await on(today, async (ctx) => {
      expect(await balanceOf(ctx, loan)).toBe(680_000);
      // Giving up on the rest is spending, not a payment.
      await record(ctx, ME, "write-off", [
        {
          accountId: loan,
          amount: 680_000,
          categoryId: writeOffs,
          date: today,
          kind: "spending",
        },
      ]);
      expect(loanDue(await balanceOf(ctx, loan), schedule, "2027-12-31")).toBe(
        0
      );
      expect(await balanceOf(ctx, bank)).toBe(-670_000);
    });
  }
);

ledgerTest("a borrowed loan is never left without its transfer", async (on) => {
  const today = "2027-01-10";
  const { bank, loan, spending } = await on(today, async (ctx) => ({
    bank: await addBank(ctx),
    loan: await ctx.db.insert("accounts", {
      ...base,
      direction: "borrowed",
      person: "Ben",
      schedule: [],
      type: "loan",
    }),
    spending: await addCategory(ctx),
  }));
  const move = (
    from: Id<"accounts">,
    to: Id<"accounts">,
    amount: number
  ): Entry => ({ amount, date: today, from, kind: "transfer", to });
  const interest = {
    accountId: bank,
    amount: 500,
    categoryId: spending,
    date: today,
    kind: "spending",
  } as const;

  await expect(
    on(today, (ctx) => record(ctx, ME, "r", [{ ...interest, accountId: loan }]))
  ).rejects.toThrow("starts with one transfer");
  await on(today, async (ctx) => {
    await record(ctx, ME, "borrow", [move(loan, bank, 10_000)]);
    await record(ctx, ME, "pay", [move(bank, loan, 4000)]);
    expect(await balanceOf(ctx, loan)).toBe(-6000);
    await remove(ctx, ME, await idOf(ctx, "pay"));
    await expect(
      record(ctx, ME, "fee", [interest], { loanId: bank })
    ).rejects.toThrow("Choose a loan");
    await expect(
      record(ctx, ME, "fee", [{ ...interest, accountId: loan }], {
        loanId: loan,
      })
    ).rejects.toThrow("goes with");
    await record(ctx, ME, "fee", [interest], { loanId: loan });
  });
  await expect(
    on(today, (ctx) => record(ctx, ME, "r", [move(bank, loan, 10_001)]))
  ).rejects.toThrow("more than what's owed");
  await expect(
    on(today, async (ctx) => remove(ctx, ME, await idOf(ctx, "borrow")))
  ).rejects.toThrow("starts with one transfer");
  // Once its interest is gone, the transfer can be deleted, but not moved away.
  await on(today, async (ctx) => remove(ctx, ME, await idOf(ctx, "fee")));
  await expect(
    on(today, async (ctx) =>
      edit(
        ctx,
        ME,
        await idOf(ctx, "borrow"),
        move(await addBank(ctx), bank, 10_000)
      )
    )
  ).rejects.toThrow("starts with one transfer");
  await on(today, async (ctx) => {
    await remove(ctx, ME, await idOf(ctx, "borrow"));
    expect(await ctx.db.get("accounts", loan)).toBeNull();
    expect(await balanceOf(ctx, bank)).toBe(0);
  });
});

ledgerTest(
  "balances survive edits, deletes, and backdating around an adjustment",
  async (on) => {
    const { bank, cash, categoryId, other } = await on(
      "2027-01-10",
      async (ctx) => ({
        bank: await addBank(ctx),
        cash: await addBank(ctx),
        categoryId: await addCategory(ctx),
        other: await addBank(ctx),
      })
    );
    const spend = (amount: number, date: string): Entry => ({
      accountId: cash,
      amount,
      categoryId,
      date,
      kind: "spending",
    });
    await on("2027-01-10", async (ctx) => {
      await record(ctx, ME, "lunch", [spend(20_000, "2027-01-05")]);
      await adjust(ctx, ME, "count", cash, 400_000);
    });
    await on("2027-01-12", async (ctx) => {
      // The wallet was counted on the 10th, so older entries can't change it.
      await record(ctx, ME, "forgot", [spend(15_000, "2027-01-08")]);
      await edit(
        ctx,
        ME,
        await idOf(ctx, "lunch"),
        spend(25_000, "2027-01-05")
      );
      expect(await balanceOf(ctx, cash)).toBe(400_000);
      expect(
        await ctx.db.get("transactions", await idOf(ctx, "count"))
      ).toMatchObject({
        amount: 440_000,
        oldBalance: -20_000,
      });
      // Still older on the same day, because it was saved before the count.
      await edit(
        ctx,
        ME,
        await idOf(ctx, "lunch"),
        spend(25_000, "2027-01-10")
      );
      expect(await balanceOf(ctx, cash)).toBe(400_000);
      // Newer ones do, and moving one across the count moves its effect.
      await record(ctx, ME, "snack", [spend(5000, "2027-01-10")]);
      expect(await balanceOf(ctx, cash)).toBe(395_000);
      await edit(
        ctx,
        ME,
        await idOf(ctx, "forgot"),
        spend(15_000, "2027-01-12")
      );
      expect(await balanceOf(ctx, cash)).toBe(380_000);
      await remove(ctx, ME, await idOf(ctx, "snack"));
      expect(await balanceOf(ctx, cash)).toBe(385_000);

      // Both sides of a transfer move together, even when an account swaps sides.
      const move = (from: Id<"accounts">, to: Id<"accounts">): Entry => ({
        amount: 100_000,
        date: "2027-01-11",
        from,
        kind: "transfer",
        to,
      });
      await record(ctx, ME, "move", [move(cash, bank)]);
      await record(ctx, ME, "move", [move(cash, bank)]); // a retry
      expect(await balanceOf(ctx, bank)).toBe(100_000);
      await edit(ctx, ME, await idOf(ctx, "move"), move(bank, other));
      expect(await balanceOf(ctx, cash)).toBe(385_000);
      expect(await balanceOf(ctx, bank)).toBe(-100_000);
      expect(await balanceOf(ctx, other)).toBe(100_000);
      await remove(ctx, ME, await idOf(ctx, "move"));
      expect(await balanceOf(ctx, other)).toBe(0);
    });
  }
);

ledgerTest("entries reject other people's records and bad details", (on) =>
  on("2027-01-01", async (ctx) => {
    const [mine, theirs] = [await addBank(ctx), await addBank(ctx, "them")];
    const food = await addCategory(ctx);
    const good = {
      accountId: mine,
      amount: 100,
      categoryId: food,
      date: "2027-01-01",
      kind: "spending",
      subcategoryId: await addCategory(ctx, { parentId: food }),
    } as const;
    const { amount, date } = good;
    const save = (entry: Entry, userId = ME) =>
      record(ctx, userId, "r", [entry]);
    const another = await addCategory(ctx);
    const rejected: [error: string, entry: Entry, userId?: string][] = [
      ["Not found", { amount, date, from: mine, kind: "transfer", to: theirs }],
      ["Not found", { ...good, accountId: theirs }, "them"],
      ["a category", { ...good, categoryId: another }],
      ["greater than zero", { ...good, amount: 0.5 }],
      ["today or an earlier", { ...good, date: "2027-01-02" }],
      ["today or an earlier", { ...good, date: "2026-02-30" }],
    ];
    await Promise.all(
      rejected.map(([error, entry, userId]) =>
        expect(save(entry, userId)).rejects.toThrow(error)
      )
    );
    await save(good);
    const id = await idOf(ctx, "r");
    await expect(remove(ctx, "them", id)).rejects.toThrow("Not found");
    await expect(edit(ctx, "them", id, good)).rejects.toThrow("Not found");
  })
);
