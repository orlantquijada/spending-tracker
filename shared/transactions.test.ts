import { expect, test } from "bun:test";
import type { ListRow, Side } from "./transactions";
import { dayTotal, describe, filterRows } from "./transactions";

test("a transfer shows once, or on the account you picked, and never counts", () => {
  const date = "2027-01-10";
  const rows: ListRow[] = [
    {
      _id: "lunch",
      accountId: "bank",
      amount: -200,
      categoryId: "food",
      date,
      kind: "spending",
    },
    {
      _id: "pay",
      accountId: "bank",
      amount: 900,
      categoryId: "salary",
      date,
      kind: "income",
    },
    {
      _id: "out",
      accountId: "bank",
      amount: -500,
      date,
      kind: "transfer",
      otherAccountId: "cash",
    },
    {
      _id: "in",
      accountId: "cash",
      amount: 500,
      date,
      kind: "transfer",
      otherAccountId: "bank",
    },
    {
      _id: "fix",
      accountId: "cash",
      amount: 7,
      date,
      kind: "adjustment",
      oldBalance: 0,
    },
  ];
  const accounts: Side[] = [
    { _id: "bank", name: "BPI", type: "debit" },
    { _id: "cash", name: "Wallet", type: "cash" },
    { _id: "ana", direction: "lent", name: "Ana", type: "loan" },
  ];
  const ids = (filter: Parameters<typeof filterRows>[1]) =>
    filterRows(rows, filter, accounts).map(({ _id }) => _id);
  expect(ids({})).toEqual(["lunch", "pay", "out"]);
  expect(ids({ account: "cash" })).toEqual(["in", "fix"]);
  expect(ids({ account: "bank", category: "food" })).toEqual(["lunch"]);
  expect(dayTotal(rows)).toBe(700);
});

test("a loan's transfers show what they did to the bank", () => {
  const accounts: Side[] = [
    { _id: "bank", name: "BPI", type: "debit" },
    { _id: "ana", direction: "lent", name: "Ana", type: "loan" },
    { _id: "ben", direction: "borrowed", name: "Ben", type: "loan" },
  ];
  // What each did to the loan, and the bank gets the opposite.
  const moves = [
    ["ana", 900],
    ["ana", -200],
    ["ben", -900],
    ["ben", 200],
  ] as const;
  const rows = moves.flatMap(([loan, amount], i): ListRow[] => {
    const both = { date: "2027-01-10", kind: "transfer" } as const;
    return [
      {
        ...both,
        _id: `loan${i}`,
        accountId: loan,
        amount,
        otherAccountId: "bank",
      },
      {
        ...both,
        _id: `bank${i}`,
        accountId: "bank",
        amount: 0 - amount,
        otherAccountId: loan,
      },
    ];
  });
  expect(
    filterRows(rows, {}, accounts).map((row) => [
      describe(row, accounts, []).title,
      row.amount,
    ])
  ).toEqual([
    ["Lent to Ana", -900],
    ["Payment from Ana", 200],
    ["Borrowed from Ben", 900],
    ["Payment to Ben", -200],
  ]);
});
