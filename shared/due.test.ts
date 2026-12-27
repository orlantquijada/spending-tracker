import { expect, test } from "bun:test";
import type { Change } from "./due";
import { availableCredit, statementDue } from "./due";

test("a statement counts payments, not other changes after it closed", () => {
  // ₱5,000 at closing, then a ₱1,000 cash advance, ₱300 lunch, ₱2,000 paid.
  const since: Change[] = [
    { amount: -100_000, kind: "transfer" },
    { amount: -30_000, kind: "spending" },
    { amount: 200_000, kind: "transfer" },
  ];
  expect(statementDue(-430_000, since, { minimum: 250_000 })).toEqual({
    full: 300_000,
    minimum: 50_000,
  });
  // The bank says ₱5,500, because one purchase was never logged.
  expect(statementDue(-430_000, since, { balance: 550_000 }).full).toBe(
    350_000
  );
});

test("a statement never asks for more than what's owed", () => {
  // ₱200 left of ₱5,000 after a refund, so the ₱500 minimum drops too.
  const refund: Change[] = [{ amount: 480_000, kind: "income" }];
  expect(statementDue(-20_000, refund, { minimum: 50_000 })).toEqual({
    full: 20_000,
    minimum: 20_000,
  });
  // Counting the card since then beats the minimum. The log had ₱300 at closing.
  const counted: Change[] = [{ amount: 30_000, kind: "adjustment" }];
  expect(statementDue(0, counted, { minimum: 50_000 }).full).toBe(0);
});

test("stopping an installment frees up its credit", () => {
  const card = { balance: -300_000, limit: 5_000_000 };
  const installment = { unbilled: 900_000 };
  expect(availableCredit(card, [{ installment }])).toBe(4_700_000);
});
