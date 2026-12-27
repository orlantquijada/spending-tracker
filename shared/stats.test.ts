import { expect, test } from "bun:test";
import { sumDays, weeksOf } from "./stats";
import type { ListRow } from "./transactions";

test("a month's calendar starts on the right weekday", () => {
  // February 2026 starts on a Sunday, and August 2026 on a Saturday.
  const february = weeksOf("2026-02");
  expect(february).toHaveLength(4);
  expect([february[0]?.[0], february[3]?.[6]]).toEqual([
    "2026-02-01",
    "2026-02-28",
  ]);
  const august = weeksOf("2026-08");
  expect(august).toHaveLength(6);
  expect(august[0]?.slice(5)).toEqual([undefined, "2026-08-01"]);
  expect(august[5]?.slice(0, 3)).toEqual([
    "2026-08-30",
    "2026-08-31",
    undefined,
  ]);
});

test("each day adds up income and spending apart, without moved money", () => {
  const row = { _id: "", accountId: "bank" };
  const entry = { ...row, categoryId: "food" };
  const rows: ListRow[] = [
    { ...entry, amount: -200, date: "2027-01-09", kind: "spending" },
    { ...entry, amount: -30, date: "2027-01-09", kind: "spending" },
    { ...entry, amount: 900, date: "2027-01-09", kind: "income" },
    { ...entry, amount: -4, date: "2027-01-10", kind: "spending" },
    {
      ...row,
      amount: -500,
      date: "2027-01-10",
      kind: "transfer",
      otherAccountId: "cash",
    },
    {
      ...row,
      amount: 7,
      date: "2027-01-11",
      kind: "adjustment",
      oldBalance: 0,
    },
  ];
  expect(sumDays(rows)).toEqual({
    days: new Map([
      ["2027-01-09", { income: 900, spending: 230 }],
      ["2027-01-10", { income: 0, spending: 4 }],
    ]),
    total: { income: 900, spending: 234 },
  });
});
