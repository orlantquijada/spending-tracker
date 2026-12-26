import { expect, test } from "bun:test";
import { groupSums } from "./summary";

test("the same money reads by category and by account", () => {
  const sums = [
    { accountId: "cash", amount: 1000, categoryId: "food" },
    { accountId: "card", amount: 5000, categoryId: "food" },
    { accountId: "card", amount: 9500, categoryId: "shopping" },
  ];
  expect(groupSums(sums, "category")).toEqual([
    { amount: 9500, id: "shopping", parts: [{ amount: 9500, id: "card" }] },
    {
      amount: 6000,
      id: "food",
      parts: [
        { amount: 5000, id: "card" },
        { amount: 1000, id: "cash" },
      ],
    },
  ]);
  expect(groupSums(sums, "account")).toEqual([
    {
      amount: 14_500,
      id: "card",
      parts: [
        { amount: 9500, id: "shopping" },
        { amount: 5000, id: "food" },
      ],
    },
    { amount: 1000, id: "cash", parts: [{ amount: 1000, id: "food" }] },
  ]);
});
