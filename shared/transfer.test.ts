import { expect, test } from "bun:test";
import { payChoices, toTransferDraft } from "./transfer";

test("a transfer opens the same from either account", () => {
  const draft = { amount: "50.25", date: "2027-01-10", note: "" };
  const row = { date: "2027-01-10" };
  expect([
    toTransferDraft({
      ...row,
      accountId: "bank",
      amount: -5025,
      otherAccountId: "card",
    }),
    toTransferDraft({
      ...row,
      accountId: "card",
      amount: 5025,
      otherAccountId: "bank",
    }),
  ]).toEqual([
    { ...draft, from: "bank", to: "card" },
    { ...draft, from: "bank", to: "card" },
  ]);
});

test("a card offers what's owed, once each, and no guess before the first statement", () => {
  const card = {
    _id: "card",
    archived: false,
    name: "Visa",
    type: "credit",
  } as const;
  const labels = (
    balance: number,
    full: number,
    minimum: number,
    ask = false
  ) =>
    payChoices(
      { ...card, balance, card: { ask, full, minimum } },
      "2027-01-10"
    ).map(({ label }) => label);
  expect(labels(-90_000, 80_000, 5000)).toEqual([
    "Everything ₱900",
    "Statement ₱800",
    "Minimum ₱50",
  ]);
  expect(labels(-80_000, 80_000, 0)).toEqual(["Everything ₱800"]);
  expect(labels(-90_000, 90_001, 0, true)).toEqual(["Everything ₱900"]);
  expect(labels(2000, 0, 0)).toEqual([]);
});
