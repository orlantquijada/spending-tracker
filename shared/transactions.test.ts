import { expect, test } from "bun:test";
import type { ListRow } from "./transactions";
import { dayTotal, filterRows } from "./transactions";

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
  const ids = (filter: Parameters<typeof filterRows>[1]) =>
    filterRows(rows, filter).map(({ _id }) => _id);
  expect(ids({})).toEqual(["lunch", "pay", "out"]);
  expect(ids({ account: "cash" })).toEqual(["in", "fix"]);
  expect(ids({ account: "bank", category: "food" })).toEqual(["lunch"]);
  expect(dayTotal(rows)).toBe(700);
});
