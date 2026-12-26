import { expect, test } from "bun:test";
import { EMPTY_BUDGET, groupBudgets, readBudget } from "./budgets";

const budget = (_id: string, amount: number, spent: number, more = {}) => ({
  _id,
  amount,
  categoryId: _id,
  from: "2026-12-01",
  spent,
  to: "2026-12-31",
  ...more,
});

test("a total counts a sub-category once, unless its parent's dates differ", () => {
  const week = { from: "2026-12-20", to: "2026-12-26" };
  const groups = groupBudgets([
    budget("lunch", 2000, 500, { parentId: "food" }),
    budget("food", 5000, 1700),
    budget("coffee", 300, 90, { parentId: "food", ...week }),
    budget("movies", 400, 60, { parentId: "fun" }),
  ]);
  expect(groups).toMatchObject([
    { amount: 300, spent: 90, ...week },
    { amount: 5400, spent: 1760, to: "2026-12-31" },
  ]);
});

test("a new budget counts from the start of the month or the week", () => {
  const read = (patch: Partial<typeof EMPTY_BUDGET>) =>
    readBudget({ ...EMPTY_BUDGET, amount: "1,500", ...patch }, "2026-12-29");
  expect(read({})).toEqual({
    amount: 150_000,
    every: { count: 1, unit: "month" },
    startDate: "2026-12-01",
  });
  // A Tuesday, so its week began on the 27th.
  expect(read({ period: "week" })?.startDate).toBe("2026-12-27");
  expect(read({ count: "53", period: "custom", unit: "week" })).toBeUndefined();
  expect(read({ amount: "0" })).toBeUndefined();
});
