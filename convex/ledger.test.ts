import { afterEach, expect, setSystemTime, test } from "bun:test";
import {
  availableCredit,
  lastStatement,
  loanDue,
  statementDue,
} from "../shared/due";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import type { Entry } from "./ledger";
import { adjust, checkLoans, edit, record, remove } from "./ledger";
import { handleDate, postNext } from "./recurring";
import type { On } from "./testing.helpers";
import {
  addBank,
  addCard,
  addCategory,
  addInstallment,
  at,
  balanceOf,
  base,
  checkSums,
  every,
  history,
  idOf,
  ME,
  openLedger,
  runJob,
} from "./testing.helpers";

afterEach(() => {
  setSystemTime();
});

function ledgerTest(name: string, run: (on: On) => Promise<void>) {
  test(name, async () => {
    const on = openLedger();
    await run(on);
    await on("2030-01-01", checkSums);
  });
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
      record(ctx, ME, date, {
        amount,
        date,
        from: bank,
        kind: "transfer",
        to: card,
      });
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
    // A bill that isn't automatic waits for a person.
    await on("2027-03-20", async (ctx) => {
      expect(await postNext(ctx, bill)).toBe(false);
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
      await record(ctx, ME, "pay", {
        amount: 300_000,
        date: "2027-03-31",
        from: bank,
        kind: "transfer",
        to: card,
      });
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
      await remove(ctx, ME, at(await history(ctx, card), 0)._id);
      await runJob(ctx, laptop);
      expect(await balanceOf(ctx, card)).toBe(-800_000);
    });
  }
);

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
        loanId: loan,
      }) as const;

    await on(today, async (ctx) => {
      const due = async (day: string) =>
        loanDue(await balanceOf(ctx, loan), schedule, day);
      await record(ctx, ME, "lend", lend(1_000_000));
      expect(await due("2027-01-14")).toBe(0);
      await record(ctx, ME, "jan", repay(200_000, "2027-01-15"));
      expect(await due("2027-01-15")).toBe(0);
      await record(ctx, ME, "feb", repay(120_000, "2027-02-15"));
      expect(await balanceOf(ctx, loan)).toBe(680_000);
      expect(await due("2027-02-15")).toBe(80_000);
      expect(await due("2027-03-15")).toBe(280_000);

      // ₱2,900, of which ₱100 is interest. Only ₱2,800 repays the loan.
      await record(ctx, ME, "mar", repay(280_000, "2027-03-15"));
      await record(ctx, ME, "mar:interest", paidInterest("2027-03-15"));
      expect(await due("2027-03-15")).toBe(0);
      expect(await balanceOf(ctx, bank)).toBe(-390_000);
      // The loan's log can still find the interest without the payment.
      await remove(ctx, ME, await idOf(ctx, "mar"));
      expect(await due("2027-03-15")).toBe(280_000);
      expect(await balanceOf(ctx, bank)).toBe(-670_000);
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
      (ctx) => record(ctx, ME, "more", lend(100_000, today)),
      (ctx) => record(ctx, ME, "over", repay(680_001, today)),
      (ctx) => adjust(ctx, ME, "adjust", loan, 0),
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
      await record(ctx, ME, "write-off", {
        accountId: loan,
        amount: 680_000,
        categoryId: writeOffs,
        date: today,
        kind: "spending",
      });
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
    loanId: loan,
  } as const;

  await expect(
    on(today, (ctx) =>
      record(ctx, ME, "r", { ...interest, accountId: loan, loanId: undefined })
    )
  ).rejects.toThrow("starts with one transfer");
  await on(today, async (ctx) => {
    await record(ctx, ME, "borrow", move(loan, bank, 10_000));
    await record(ctx, ME, "pay", move(bank, loan, 4000));
    expect(await balanceOf(ctx, loan)).toBe(-6000);
    await remove(ctx, ME, await idOf(ctx, "pay"));
    // Interest paid is spending, from an account that isn't a loan.
    const wrong = [{ loanId: bank }, { accountId: loan }, { kind: "income" }];
    await Promise.all(
      wrong.map((fields) =>
        expect(
          record(ctx, ME, "fee", { ...interest, ...fields } as Entry)
        ).rejects.toThrow("Choose a loan")
      )
    );
    await record(ctx, ME, "fee", interest);
  });
  await expect(
    on(today, (ctx) => record(ctx, ME, "r", move(bank, loan, 10_001)))
  ).rejects.toThrow("more than the loan");
  await expect(
    on(today, async (ctx) => remove(ctx, ME, await idOf(ctx, "borrow")))
  ).rejects.toThrow("payments first");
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
  ).rejects.toThrow("from the loan instead");
  await on(today, async (ctx) => {
    await remove(ctx, ME, await idOf(ctx, "borrow"));
    expect(await ctx.db.get("accounts", loan)).toBeNull();
    expect(await balanceOf(ctx, bank)).toBe(0);
  });
});

ledgerTest("entries reject details that don't belong together", (on) =>
  on("2027-01-01", async (ctx) => {
    const food = await addCategory(ctx);
    const good = {
      accountId: await addBank(ctx),
      amount: 100,
      categoryId: food,
      date: "2027-01-01",
      kind: "spending",
      subcategoryId: await addCategory(ctx, { parentId: food }),
    } as const;
    const plain = { ...good, subcategoryId: undefined };
    const theirLoan = await ctx.db.insert("accounts", {
      ...base,
      direction: "borrowed",
      person: "Ben",
      schedule: [],
      type: "loan",
      userId: "them",
    });
    const theirSub = await addCategory(ctx, {
      parentId: food,
      userId: "them",
    });
    const income = await addCategory(ctx, { kind: "income" });
    const rejected: [error: string, entry: Entry][] = [
      ["Not found", { ...good, loanId: theirLoan }],
      ["Not found", { ...good, subcategoryId: theirSub }],
      ["a category", { ...good, categoryId: await addCategory(ctx) }],
      ["a category", { ...plain, categoryId: income }],
      ["a category", { ...plain, categoryId: good.subcategoryId }],
      ["greater than zero", { ...good, amount: 0.5 }],
      ["greater than zero", { ...good, amount: -100 }],
      ["today or an earlier", { ...good, date: "2027-01-02" }],
      ["today or an earlier", { ...good, date: "2026-02-30" }],
    ];
    await Promise.all(
      rejected.map(([error, entry]) =>
        expect(record(ctx, ME, "r", entry)).rejects.toThrow(error)
      )
    );
    await expect(adjust(ctx, ME, "a", good.accountId, 0.5)).rejects.toThrow(
      "valid amount"
    );
    expect(await record(ctx, ME, "r", good)).toBe(true);
  })
);

ledgerTest(
  "an entry the typed balance already includes doesn't change it",
  async (on) => {
    await on("2027-01-10", async (ctx) => {
      const accountId = await addBank(ctx);
      const lunch = {
        accountId,
        amount: 18_500,
        categoryId: await addCategory(ctx),
        date: "2027-01-10",
        kind: "spending",
      } as const;
      await adjust(ctx, ME, "open", accountId, 250_000);
      await adjust(ctx, ME, "again", accountId, 240_000);
      await record(ctx, ME, "lunch", { ...lunch, counted: [accountId] });
      await record(ctx, ME, "dinner", { ...lunch, amount: 10_000 });
      expect(await balanceOf(ctx, accountId)).toBe(230_000);
      const amounts = (await history(ctx, accountId)).map((row) => row.amount);
      expect(amounts).toEqual([250_000, -18_500, 8500, -10_000]);
      // Fixing a typo later doesn't change what was counted.
      const id = await idOf(ctx, "lunch");
      await edit(ctx, ME, id, { ...lunch, amount: 20_000 });
      expect(await balanceOf(ctx, accountId)).toBe(230_000);
    });
  }
);
