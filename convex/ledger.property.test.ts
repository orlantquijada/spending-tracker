// biome-ignore-all lint/performance/noAwaitInLoops: steps run in order.
import { afterEach, expect, setSystemTime, test } from "bun:test";
import {
  array,
  assert,
  boolean,
  constantFrom,
  record as fields,
  integer,
  oneof,
  property,
} from "fast-check";
import { nextRepeat } from "../shared/dates";
import { loanDue, nextLoanDue } from "../shared/due";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import type { Entry } from "./ledger";
import { adjust, edit, record, remove, removeAccount } from "./ledger";
import { handleDate, postNext } from "./recurring";
import {
  addBank,
  addCard,
  addCategory,
  at,
  base,
  checkSums,
  idOf,
  ME,
  openLedger,
} from "./testing.helpers";

// Runs random steps against the real code and a much simpler model of it, and
// checks that they agree after every step.

afterEach(() => {
  setSystemTime();
});

const day = (days: number) =>
  new Date(Date.UTC(2027, 0, 31 + days)).toISOString().slice(0, 10);

/** Whether a step was refused. A refused step saves nothing. */
const refused = (step: Promise<unknown>) =>
  step.then(
    () => false,
    () => true
  );

const small = (max: number, min = 0) => integer({ max, min });

test("balances match a plain replay of everything saved", async () => {
  const THEM = "them";
  const details = fields({
    ago: small(4),
    // Few amounts, so some edits change only the date or the account.
    amount: small(3, 1),
    category: constantFrom(ME, ME, ME, ME, THEM),
    // The accounts whose balance that day already includes it.
    counted: constantFrom("none", "none", "from", "to", "both"),
    from: small(4),
    kind: constantFrom("income", "spending", "transfer", "transfer"),
    to: small(4),
  });
  const step = fields({
    account: small(4),
    balance: small(1000, -1000),
    details,
    pick: small(99),
    type: oneof(
      {
        arbitrary: constantFrom(
          "add",
          "add",
          "adjust",
          "edit",
          "remove",
          "retry"
        ),
        weight: 12,
      },
      // Rare, because nothing more can happen to a deleted account.
      { arbitrary: constantFrom("delete"), weight: 1 }
    ),
    user: constantFrom(ME, ME, ME, ME, THEM),
    wait: small(2),
  });

  await assert(
    property(array(step, { maxLength: 25, size: "max" }), async (steps) => {
      const on = openLedger();
      const GONE = "nobody";
      const owners = [ME, ME, ME, THEM, ME];
      // A goal only takes transfers with cash or a bank. The money stays there,
      // and what the goal has in each never goes below zero.
      const CARD = 2;
      const GOAL = 4;
      const { accounts, categories } = await on(day(0), async (ctx) => ({
        accounts: [
          await addBank(ctx),
          await addBank(ctx),
          await addCard(ctx),
          await addBank(ctx, THEM),
          await ctx.db.insert("accounts", {
            ...base,
            target: 5,
            type: "goal",
          }),
        ],
        categories: {
          income: {
            [ME]: await addCategory(ctx, { kind: "income" }),
            [THEM]: await addCategory(ctx, { kind: "income", userId: THEM }),
          },
          spending: {
            [ME]: await addCategory(ctx),
            [THEM]: await addCategory(ctx, { userId: THEM }),
          },
        },
      }));

      // The model: what was saved, in the order it was saved. A balance is a
      // replay by date, where an adjustment sets it to what was counted.
      interface Saved {
        balance?: number;
        date: string;
        /** Where the goal's money is. */
        holder?: number;
        id: Id<"transactions">;
        kind: Doc<"transactions">["kind"];
        moves: [account: number, amount: number][];
        requestId: string;
        retry: (ctx: MutationCtx) => Promise<unknown>;
        user: string;
      }
      let log: Saved[] = [];
      const replay = (
        account: number,
        rows: Pick<Saved, "balance" | "date" | "moves">[] = log
      ) =>
        rows
          .toSorted((a, b) => a.date.localeCompare(b.date))
          .reduce((sum, { balance, moves }) => {
            const mine = moves.filter(([moved]) => moved === account);
            if (balance !== undefined && mine.length > 0) {
              return balance;
            }
            return mine.reduce((all, [, amount]) => all + amount, sum);
          }, 0);

      const goalFits = (rows: Pick<Saved, "holder" | "moves">[]) =>
        owners.every(
          (_, index) =>
            rows
              .filter(({ holder }) => holder === index)
              .reduce((sum, { moves }) => sum + at(moves, 0)[1], 0) >= 0
        );

      const lastCorrection = (account: number, date: string) =>
        log
          .filter(
            ({ balance, date: made, moves }) =>
              balance !== undefined &&
              made === date &&
              moves[0]?.[0] === account
          )
          .slice(-1);

      const checkAll = (date: string) =>
        on(date, async (ctx) => {
          await checkSums(ctx);
          const saved = await Promise.all(
            accounts.map((id) => ctx.db.get("accounts", id))
          );
          expect(saved.map((row) => row?.balance)).toEqual(
            accounts.map((_, index) =>
              owners[index] === GONE ? undefined : replay(index)
            )
          );
          const rows = await ctx.db.query("transactions").collect();
          expect(rows).toHaveLength(log.flatMap((row) => row.moves).length);
          for (const row of rows) {
            expect(row.userId).toBe(
              at(owners, accounts.indexOf(row.accountId))
            );
            if (row.kind === "transfer") {
              const sides = rows.filter((r) => r.requestId === row.requestId);
              const alone = row.accountId === accounts[GOAL];
              expect(sides).toHaveLength(alone ? 1 : 2);
              expect(sides.reduce((sum, r) => sum + r.amount, 0)).toBe(
                alone ? row.amount : 0
              );
            }
          }
        });

      let today = 0;
      for (const [i, { account, balance, pick, type, user, ...rest }] of [
        ...steps.entries(),
      ]) {
        today += rest.wait;
        const { ago, amount, category, from, to } = rest.details;
        const { counted: which } = rest.details;
        const counted = [from, to].filter(
          (_, side) => which === "both" || which === ["from", "to"][side]
        );
        const old = log[pick % (log.length || 1)];
        // An edit can't change the kind, so most try the one it has.
        const kind =
          type === "edit" && old && old.kind !== "adjustment" && pick < 90
            ? old.kind
            : rest.details.kind;
        const date = day(today - ago);
        const shared = {
          amount,
          counted: counted.map((index) => at(accounts, index)),
          date,
        };
        const entry: Entry =
          kind === "transfer"
            ? {
                ...shared,
                from: at(accounts, from),
                kind,
                to: at(accounts, to),
              }
            : {
                ...shared,
                accountId: at(accounts, from),
                categoryId: categories[kind][category as "me"],
                kind,
              };
        const sides: Saved["moves"] = [
          [from, -amount],
          [to, amount],
        ];
        const saves = kind === "transfer" && [from, to].includes(GOAL);
        const holder = saves ? from + to - GOAL : undefined;
        const transfer = saves
          ? sides.filter(([moved]) => moved === GOAL)
          : sides;
        const moves: Saved["moves"] =
          kind === "transfer"
            ? transfer
            : [[from, kind === "income" ? amount : -amount]];
        const valid =
          kind === "transfer"
            ? from !== to &&
              owners[from] === user &&
              owners[to] === user &&
              holder !== CARD
            : owners[from] === user && category === user && from !== GOAL;
        const requestId = `r${i}`;

        if (type === "add") {
          const retry = (ctx: MutationCtx) =>
            record(ctx, user, requestId, entry);
          const allowed = valid && goalFits([...log, { holder, moves }]);
          expect(await refused(on(day(today), retry))).toBe(!allowed);
          if (allowed) {
            const id = await on(day(today), (ctx) =>
              idOf(ctx, requestId, user)
            );
            // It's as if that day's last correction came after it, and found
            // what the day ended with.
            const corrections = moves.flatMap(([moved]) =>
              counted.includes(moved) ? lastCorrection(moved, date) : []
            );
            const until = log.filter((saved) => saved.date <= date);
            for (const found of corrections) {
              found.balance = replay(at(found.moves, 0)[0], until);
              found.id = await on(day(today), (ctx) =>
                idOf(ctx, found.requestId, user)
              );
            }
            log = [
              ...log.filter((saved) => !corrections.includes(saved)),
              { date, holder, id, kind, moves, requestId, retry, user },
              ...corrections,
            ];
          }
        } else if (type === "adjust") {
          const retry = (ctx: MutationCtx) =>
            adjust(ctx, user, requestId, at(accounts, account), balance);
          const allowed = owners[account] === user && account !== GOAL;
          expect(await refused(on(day(today), retry))).toBe(!allowed);
          if (allowed) {
            const id = await on(day(today), (ctx) =>
              idOf(ctx, requestId, user)
            );
            log.push({
              balance,
              date: day(today),
              id,
              kind: "adjustment",
              moves: [[account, 0]],
              requestId,
              retry,
              user,
            });
          }
        } else if (type === "delete") {
          const mine = log.filter(
            ({ holder: held, moves: made }) =>
              held === account || made.some(([moved]) => moved === account)
          );
          const allowed =
            owners[account] === user &&
            mine.every((saved) => saved.kind === "adjustment");
          expect(
            await refused(
              on(day(today), (ctx) =>
                removeAccount(ctx, user, at(accounts, account))
              )
            )
          ).toBe(!allowed);
          if (allowed) {
            owners[account] = GONE;
            log = log.filter((saved) => !mine.includes(saved));
          }
        } else if (old && type === "edit") {
          const allowed =
            valid &&
            old.user === user &&
            old.kind === kind &&
            // One row can't become two.
            old.moves.length === moves.length &&
            goalFits(
              log.map((saved) => (saved === old ? { holder, moves } : saved))
            );
          expect(
            await refused(
              on(day(today), (ctx) => edit(ctx, user, old.id, entry))
            )
          ).toBe(!allowed);
          if (allowed) {
            Object.assign(old, { date, holder, moves });
          }
        } else if (old && type === "remove") {
          const others = log.filter((saved) => saved !== old);
          const allowed = old.user === user && goalFits(others);
          expect(
            await refused(on(day(today), (ctx) => remove(ctx, user, old.id)))
          ).toBe(!allowed);
          log = allowed ? others : log;
        } else if (old) {
          await on(day(today), old.retry);
        }

        await checkAll(day(today));
      }
    })
  );
});

test("an installment bills its price once, on every date in turn", async () => {
  const setup = fields({
    // False is a bill, which only a person pays.
    auto: boolean(),
    count: small(6, 1),
    every: fields({
      count: small(3, 1),
      unit: constantFrom("day", "week", "month"),
    }),
    price: small(1000, 6),
  });
  const step = fields({
    // How much a person types: the usual amount, everything left, or a typo.
    amount: oneof(constantFrom("usual", "all"), small(1200, 1)),
    pick: small(99),
    type: constantFrom("job", "job", "pay", "skip", "retry", "edit", "remove"),
    wait: small(40),
  });

  await assert(
    property(
      setup,
      array(step, { maxLength: 25, size: "max" }),
      boolean(),
      async ({ auto, count, every, price }, steps, stops) => {
        const on = openLedger();
        const usual = Math.floor(price / count);
        const { accountId, categoryId, item } = await on(
          day(0),
          async (ctx) => {
            const account = await addBank(ctx);
            const category = await addCategory(ctx);
            return {
              accountId: account,
              categoryId: category,
              item: await ctx.db.insert("recurring", {
                accountId: account,
                amount: usual,
                auto,
                categoryId: category,
                every,
                installment: { count, left: count, unbilled: price },
                name: "Phone",
                nextDate: day(0),
                startDate: day(0),
                userId: ME,
              }),
            };
          }
        );

        // The model: which dates were handled, and what each one paid.
        const paid = new Map<string, number>();
        const handled: string[] = [];
        let next = day(0);
        let deleted = 0;
        let payments = 0;
        const unbilled = () =>
          price - deleted - [...paid.values()].reduce((sum, n) => sum + n, 0);
        const handle = (amount?: number) => {
          if (amount !== undefined) {
            paid.set(next, amount);
            payments += 1;
          }
          handled.push(next);
          next = nextRepeat(day(0), every, next);
        };
        const checkItem = (date: string) =>
          on(date, async (ctx) => {
            const rows = await ctx.db.query("transactions").collect();
            const posted = rows.flatMap((row): [string, number][] =>
              "recurring" in row && row.recurring
                ? [[row.recurring.dueDate, -row.amount]]
                : []
            );
            expect(posted).toHaveLength(rows.length);
            expect(new Map(posted)).toEqual(paid);
            const saved = await ctx.db.get("recurring", item);
            expect(saved?.nextDate).toBe(next);
            expect(saved?.installment?.unbilled).toBe(unbilled());
          });
        // The last of `count` payments takes whatever is left.
        const job = async (date: string) => {
          const left = unbilled();
          const due = auto && next <= date && left > 0;
          expect(await on(date, (ctx) => postNext(ctx, item))).toBe(due);
          if (due) {
            handle(payments >= count - 1 ? left : Math.min(usual, left));
          }
          return due;
        };

        let today = 0;
        for (const { amount: typed, pick, type, wait } of steps) {
          today += wait;
          const date = day(today);
          const choices = { all: Math.max(1, unbilled()), usual };
          const amount = typeof typed === "number" ? typed : choices[typed];
          const tap = (dueDate: string, pays: boolean) =>
            on(date, (ctx) =>
              handleDate(
                ctx,
                ME,
                item,
                dueDate,
                pays ? { accountId, amount, date } : undefined
              )
            );
          const old = [...paid][pick % (paid.size || 1)];

          if (type === "job") {
            await job(date);
          } else if (type === "pay") {
            const allowed = amount <= unbilled();
            expect(await refused(tap(next, true))).toBe(!allowed);
            if (allowed) {
              handle(amount);
            }
          } else if (type === "skip") {
            await tap(next, false);
            handle();
          } else if (type === "retry" && handled.length > 0) {
            // A retry, or a second phone showing a date that's gone.
            await tap(at(handled, pick % handled.length), pick % 2 === 0);
          } else if (old && type === "edit") {
            const allowed = amount - old[1] <= unbilled();
            const fix = on(date, async (ctx) =>
              edit(ctx, ME, await idOf(ctx, `${item}:${old[0]}`), {
                accountId,
                amount,
                categoryId,
                date,
                kind: "spending",
              })
            );
            expect(await refused(fix)).toBe(!allowed);
            if (allowed) {
              paid.set(old[0], amount);
            }
          } else if (old && type === "remove") {
            await on(date, async (ctx) =>
              remove(ctx, ME, await idOf(ctx, `${item}:${old[0]}`))
            );
            paid.delete(old[0]);
            if (!auto && handled.at(-1) === old[0]) {
              // The bill is due again.
              [next] = old;
              handled.pop();
            } else {
              deleted += old[1];
            }
          }
          await checkItem(date);
        }

        // Left alone, the job bills the rest and stops. A bill waits instead.
        const end = "2040-01-01";
        while (await job(end)) {
          // Each run posts one date.
        }
        await checkItem(end);
        if (!auto) {
          return;
        }
        expect(unbilled()).toBe(0);

        // Fixing a payment on a stopped item doesn't restart it.
        const [first] = paid;
        if (stops && first) {
          const [dueDate, was] = first;
          await on(end, async (ctx) => {
            await ctx.db.patch("recurring", item, { nextDate: undefined });
            await edit(ctx, ME, await idOf(ctx, `${item}:${dueDate}`), {
              accountId,
              amount: was + 1,
              categoryId,
              date: end,
              kind: "spending",
            });
            expect(await postNext(ctx, item)).toBe(false);
            const saved = await ctx.db.get("recurring", item);
            expect(saved?.installment?.unbilled).toBe(0);
          });
        }
      }
    )
  );
});

test("a loan asks for what its schedule says isn't paid yet", async () => {
  const setup = fields({
    direction: constantFrom("lent", "borrowed"),
    schedule: array(fields({ amount: small(500, 1), days: small(60) }), {
      maxLength: 5,
    }),
  });
  const step = fields({
    amount: small(600, 1),
    // Before 0 is before the loan.
    days: small(60, -5),
    pick: small(99),
    type: constantFrom("pay", "pay", "write off", "edit", "remove"),
  });

  await assert(
    property(
      setup,
      array(step, { maxLength: 12, size: "max" }),
      async ({ direction, schedule: parts }, steps) => {
        const on = openLedger();
        const today = day(60);
        const lent = direction === "lent";
        // A loan with no due dates is ₱5.
        const total = parts.reduce((sum, { amount }) => sum + amount, 0) || 500;
        const schedule = parts.map(({ amount, days }) => ({
          amount,
          date: day(days),
        }));
        const { bank, categoryId, loan } = await on(today, async (ctx) => {
          const ids = {
            bank: await addBank(ctx),
            categoryId: await addCategory(ctx, {
              kind: lent ? "spending" : "income",
            }),
            loan: await ctx.db.insert("accounts", {
              ...base,
              direction,
              person: "Ana",
              schedule,
              type: "loan",
            }),
          };
          await record(ctx, ME, "start", {
            amount: total,
            date: day(0),
            from: lent ? ids.bank : ids.loan,
            kind: "transfer",
            to: lent ? ids.loan : ids.bank,
          });
          return ids;
        });

        // The model: each payment, and the oldest dates it covers first.
        const payments = new Map<
          string,
          { amount: number; writeOff: boolean }
        >();
        const paid = () =>
          [...payments.values()].reduce((sum, { amount }) => sum + amount, 0);
        const unpaidBy = (date: string) => {
          let money = paid();
          let due = 0;
          for (const part of schedule.toSorted((a, b) =>
            a.date.localeCompare(b.date)
          )) {
            const covered = Math.min(money, part.amount);
            money -= covered;
            due += part.date <= date ? part.amount - covered : 0;
          }
          return due;
        };

        for (const [i, { amount, days, pick, type }] of steps.entries()) {
          const picked = [...payments][pick % (payments.size || 1)];
          const changes = type === "edit" || type === "remove";
          if (changes && !picked) {
            continue;
          }
          const [requestId, old] =
            changes && picked ? picked : [`p${i}`, undefined];
          const writeOff = old?.writeOff ?? type === "write off";
          const entry: Entry = writeOff
            ? {
                accountId: loan,
                amount,
                categoryId,
                date: day(days),
                kind: lent ? "spending" : "income",
              }
            : {
                amount,
                date: day(days),
                from: lent ? loan : bank,
                kind: "transfer",
                to: lent ? bank : loan,
              };
          const change = on(today, async (ctx) => {
            if (!old) {
              return record(ctx, ME, requestId, entry);
            }
            const id = await idOf(ctx, requestId);
            return type === "edit"
              ? edit(ctx, ME, id, entry)
              : remove(ctx, ME, id);
          });
          const allowed =
            type === "remove" ||
            (days >= 0 && paid() - (old?.amount ?? 0) + amount <= total);
          expect(await refused(change)).toBe(!allowed);
          if (allowed && type === "remove") {
            payments.delete(requestId);
          } else if (allowed) {
            payments.set(requestId, { amount, writeOff });
          }

          await on(today, async (ctx) => {
            await checkSums(ctx);
            const account = await ctx.db.get("accounts", loan);
            const owed = Math.abs(account?.balance ?? Number.NaN);
            expect(owed).toBe(total - paid());
            for (const late of [-1, 0, 15, 30, 60]) {
              expect(loanDue(owed, schedule, day(late))).toBe(
                unpaidBy(day(late))
              );
              // The oldest date with something unpaid, with all that's late.
              const next = schedule
                .map(({ date }) => date)
                .filter((date) => unpaidBy(date) > 0)
                .reduce((a, b) => (a && a < b ? a : b), "");
              expect(nextLoanDue(owed, schedule, day(late))).toEqual(
                next
                  ? {
                      amount: Math.max(unpaidBy(next), unpaidBy(day(late))),
                      date: next,
                    }
                  : undefined
              );
            }
          });
        }
      }
    )
  );
});
