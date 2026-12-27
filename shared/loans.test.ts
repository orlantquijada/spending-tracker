import { expect, test } from "bun:test";
import {
  assert,
  constantFrom,
  record as fields,
  integer,
  property,
} from "fast-check";
import type { LoanDraft } from "./loans";
import { loanTotals, readLoan, readLoanPay, toLoanDraft, toLog } from "./loans";

const today = "2027-01-31";
const form: LoanDraft<string> = {
  accountId: "bank",
  amount: "100",
  count: "1",
  direction: "lent",
  due: "split",
  note: "",
  payments: "3",
  person: "Ana",
  unit: "month",
};

test("a schedule splits the whole loan, from a month after it", () => {
  expect(readLoan(form, today)?.schedule).toEqual([
    { amount: 3333, date: "2027-02-28" },
    { amount: 3333, date: "2027-03-28" },
    { amount: 3334, date: "2027-04-28" },
  ]);
});

test("the totals name each way there's money, and never go blank", () => {
  const totals = (...balances: number[]) =>
    loanTotals(balances.map((balance) => ({ balance })) as never);
  expect(totals(300, -200, 100)).toEqual([
    { amount: 400, label: "Owed to you" },
    { amount: 200, label: "You owe" },
  ]);
  expect(totals(-200)).toEqual([{ amount: 200, label: "You owe" }]);
  expect(totals(0)).toEqual([{ amount: 0, label: "Owed to you" }]);
});

test("saving a loan's form again without changes keeps its schedule", async () => {
  const drafts = fields({
    count: integer({ max: 60, min: 1 }),
    day: integer({ max: 1500, min: 0 }),
    due: constantFrom("none" as const, "once" as const, "split" as const),
    payments: integer({ max: 40, min: 2 }),
    total: integer({ max: 1_000_000, min: 40 }),
    unit: constantFrom("day" as const, "week" as const, "month" as const),
  });
  await assert(
    property(drafts, ({ count, day, due, payments, total, unit }) => {
      const dueDate = new Date(Date.UTC(2027, 0, 1 + day))
        .toISOString()
        .slice(0, 10);
      const draft = {
        ...form,
        amount: String(total / 100),
        count: String(count),
        due,
        dueDate,
        payments: String(payments),
        unit,
      };
      const saved = readLoan(draft, today);
      if (!saved) {
        throw new Error("Not saved");
      }
      const again = toLoanDraft({
        balance: total,
        direction: "lent",
        person: "Ana",
        schedule: saved.schedule,
        start: saved,
      });
      expect(readLoan(again, today)).toEqual(saved);
    })
  );
});

test("a payment can't take more than what's owed, or miss its category", () => {
  const read = (amount: string, interest: string, categoryId?: string) =>
    readLoanPay(
      { accountId: "bank", amount, categoryId, interest, note: "" },
      200_000,
      false,
      today
    );
  expect(read("2100", "")).toMatchObject({
    text: "Only ₱2,000 is owed. If the other ₱100 is interest, enter it below.",
  });
  expect(read("2100", "").payment).toBeUndefined();
  expect(read("2100", "100").payment).toBeUndefined();
  expect(read("2100", "100", "interest")).toMatchObject({
    payment: { amount: 210_000, interest: 10_000 },
    text: "This settles the loan.",
  });
  expect(read("50", "60", "interest").payment).toBeUndefined();
});

test("the log shows what was still owed after each row", () => {
  const row = {
    accountId: "ben",
    kind: "transfer",
    otherAccountId: "bank",
  } as const;
  const rows = [
    { ...row, _id: "d", amount: 300, date: "2027-01-20" },
    {
      _id: "c",
      accountId: "bank",
      amount: -50,
      categoryId: "fees",
      date: "2027-01-15",
      kind: "spending" as const,
    },
    { ...row, _id: "b", amount: 200, date: "2027-01-10" },
    { ...row, _id: "a", amount: -900, date: "2027-01-01" },
  ];
  const names = [{ _id: "bank", name: "BPI" }];
  const loan = { _id: "ben", balance: -400, direction: "borrowed" } as const;
  expect(
    toLog(rows, loan, names, today).map(({ after, detail, title }) => [
      title,
      detail,
      after,
    ])
  ).toEqual([
    ["Payment", "Jan 20. BPI", 400],
    ["Interest", "Jan 15. BPI", undefined],
    ["Payment", "Jan 10. BPI", 700],
    ["Borrowed", "Jan 1. BPI", 900],
  ]);
  // Money lent is the same, the other way around.
  const lent = rows.map((each) => ({ ...each, amount: 0 - each.amount }));
  expect(
    toLog(lent, { ...loan, balance: 400, direction: "lent" }, names, today).map(
      ({ after }) => after
    )
  ).toEqual([400, undefined, 700, 900]);
});
