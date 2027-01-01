import { expect, test } from "bun:test";
import type { Id } from "../convex/_generated/dataModel";
import { canPair, payChoices, toTransferDraft, transferFee } from "./transfer";

test("a transfer opens the same from either account", () => {
  const draft = { amount: "50.25", date: "2027-01-10", fee: "15", note: "" };
  const row = { date: "2027-01-10", fee: 1500 };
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
    held: [],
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

test("a fee starts as the last one between two accounts, until someone types", () => {
  const gcash = {
    _id: "gcash",
    lastFees: { bpi: 1500 },
    name: "GCash",
    type: "debit",
  } as const;
  const bpi = { _id: "bpi", name: "BPI", type: "debit" } as const;
  const goal = { _id: "goal", name: "Trip", type: "goal" } as const;
  const loan = { _id: "loan", name: "Ana", type: "loan" } as const;
  expect(transferFee(undefined, 100_000, gcash, bpi)).toEqual({
    fee: 1500,
    field: { detail: "₱1,015 leaves GCash", text: "15" },
  });
  expect(transferFee(undefined, 100_000, bpi, gcash).fee).toBe(0);
  // Clearing the field means no fee, not the last one again.
  expect(transferFee("", 100_000, gcash, bpi).fee).toBe(0);
  expect(transferFee("1o", 100_000, gcash, bpi).fee).toBeUndefined();
  expect(transferFee("-5", 100_000, gcash, bpi).fee).toBeUndefined();
  // Typed before the source changed to one that can't pay it.
  expect(transferFee("15", 100_000, goal, gcash)).toEqual({
    fee: 0,
    field: undefined,
  });
  for (const to of [goal, loan]) {
    expect(transferFee("15", 100_000, gcash, to)).toEqual({
      fee: 0,
      field: undefined,
    });
  }
});

test("a goal's money only goes back to an account that has it", () => {
  const side = (_id: string, type: "credit" | "debit" | "goal") => ({
    _id: _id as Id<"accounts">,
    held: [],
    type,
  });
  const bpi = side("bpi", "debit");
  const gcash = side("gcash", "debit");
  const visa = side("visa", "credit");
  const empty = side("empty", "goal");
  const trip = { ...empty, held: [{ accountId: bpi._id, amount: 500 }] };
  expect([
    canPair(bpi, empty),
    canPair(undefined, trip),
    canPair(trip, bpi),
    canPair(trip, undefined),
    canPair(bpi, visa),
  ]).toEqual([true, true, true, true, true]);
  expect([
    canPair(visa, trip),
    canPair(trip, visa),
    canPair(trip, gcash),
    canPair(empty, undefined),
    canPair(trip, empty),
  ]).toEqual([false, false, false, false, false]);
});
