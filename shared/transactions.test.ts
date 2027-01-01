import { expect, test } from "bun:test";
import type { Id } from "../convex/_generated/dataModel";
import { netWorth } from "./accounts";
import { toRow } from "./outbox";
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

test("a goal's money shows once, the same before and after it saves", () => {
  const bank = "bank" as Id<"accounts">;
  const trip = "trip" as Id<"accounts">;
  const accounts: (Side & { balance: number })[] = [
    { _id: bank, balance: 900, name: "BPI", type: "debit" },
    { _id: trip, balance: 300, name: "Trip", type: "goal" },
  ];
  const both = { date: "2027-01-10", kind: "transfer" } as const;
  const waiting = [
    { ...both, amount: 500, from: bank, to: trip },
    { ...both, amount: 200, from: trip, to: bank },
  ].map((entry, i) =>
    toRow({ entry, requestId: `${i}`, sending: false, userId: "me" }, accounts)
  );
  // The server keeps only the goal's row.
  const saved: ListRow[] = [500, -200].map((amount, i) => ({
    ...both,
    _id: `${i}`,
    accountId: trip,
    amount,
    otherAccountId: bank,
  }));
  expect(waiting).toEqual(saved);
  expect(
    filterRows(saved, {}, accounts).map((row) => [
      describe(row, accounts, []).title,
      row.amount,
    ])
  ).toEqual([
    ["Set aside in BPI", 500],
    ["Taken out to BPI", -200],
  ]);
  // It's still in the bank, so it counts there.
  expect(netWorth(accounts).total).toBe(900);
});
