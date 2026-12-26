import { expect, test } from "bun:test";
import { nextRepeat } from "./dates";
import { availableCredit, lastStatement, loanDue, statementDue } from "./due";

test("statements close and fall due on real days in short months", () => {
  const monthEnd = { dueDay: 21, statementDay: 31 };
  // The closing day still counts toward the statement, so it closes after.
  expect(lastStatement(monthEnd, "2027-02-28")).toEqual({
    closedOn: "2027-01-31",
    dueOn: "2027-02-21",
  });
  expect(lastStatement(monthEnd, "2027-03-01")).toEqual({
    closedOn: "2027-02-28",
    dueOn: "2027-03-21",
  });
  // Due later the same month, and across a year.
  expect(lastStatement({ dueDay: 30, statementDay: 5 }, "2028-02-06")).toEqual({
    closedOn: "2028-02-05",
    dueOn: "2028-02-29",
  });
  expect(lastStatement({ dueDay: 15, statementDay: 25 }, "2027-01-10")).toEqual(
    {
      closedOn: "2026-12-25",
      dueOn: "2027-01-15",
    }
  );
  // Never due the day it closes.
  expect(
    lastStatement({ dueDay: 31, statementDay: 30 }, "2027-03-01").dueOn
  ).toBe("2027-03-31");
});

test("a statement counts payments, not other changes after it closed", () => {
  // ₱5,000 at closing, then a ₱1,000 cash advance, ₱300 lunch, ₱2,000 paid.
  const since = [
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

test("a statement estimate asks for more when the log can't tell", () => {
  // ₱5,000 at closing, then these changes.
  const due = (...since: [kind: string, amount: number][]) =>
    statementDue(
      since.reduce((sum, [, amount]) => sum + amount, -500_000),
      since.map(([kind, amount]) => ({ amount, kind })),
      { minimum: 50_000 }
    );
  // Buying something new and returning it changes nothing.
  expect(due(["spending", -500_000], ["income", 500_000]).full).toBe(500_000);
  // The bank may not count a refund as a payment.
  expect(due(["income", 200_000], ["spending", -200_000]).full).toBe(500_000);
  // An adjustment may be a purchase missing from before it closed, or one
  // logged too high after.
  expect(due(["adjustment", -50_000]).full).toBe(550_000);
  expect(due(["spending", -200_000], ["adjustment", 100_000]).full).toBe(
    500_000
  );
  // The minimum shows a purchase is missing from the log, which only has ₱2,000
  // from after it closed.
  const lunch = [{ amount: -200_000, kind: "spending" }];
  expect(statementDue(-200_000, lunch, { minimum: 50_000 })).toEqual({
    full: 50_000,
    minimum: 50_000,
  });
  // Counting the card since then beats the minimum. The log had ₱300 at closing.
  const counted = [{ amount: 30_000, kind: "adjustment" }];
  expect(statementDue(0, counted, { minimum: 50_000 }).full).toBe(0);
  // Never more than what's owed, and lunch waits once nothing is.
  expect(due(["income", 480_000])).toEqual({ full: 20_000, minimum: 20_000 });
  for (const kind of ["income", "adjustment"]) {
    expect(due([kind, 500_000], ["spending", -30_000])).toEqual({
      full: 0,
      minimum: 0,
    });
  }
});

test("repeats keep their day after a short month", () => {
  const month = { count: 1, unit: "month" } as const;
  expect(nextRepeat("2027-01-31", month, "2027-01-31")).toBe("2027-02-28");
  expect(nextRepeat("2027-01-31", month, "2027-02-28")).toBe("2027-03-31");
  expect(nextRepeat("2027-11-30", { ...month, count: 3 }, "2027-12-01")).toBe(
    "2028-02-29"
  );
  const twoWeeks = { count: 2, unit: "week" } as const;
  expect(nextRepeat("2026-12-25", twoWeeks, "2026-12-25")).toBe("2027-01-08");
  expect(nextRepeat("2026-12-25", twoWeeks, "2026-12-01")).toBe("2026-12-25");
});

test("stopping an installment frees up its credit", () => {
  const card = { balance: -300_000, limit: 5_000_000 };
  const installment = { unbilled: 900_000 };
  expect(availableCredit(card, [{ installment, nextDate: "2027-04-30" }])).toBe(
    3_800_000
  );
  expect(availableCredit(card, [{ installment }])).toBe(4_700_000);
});

test("a loan with no due date is never due", () => {
  expect(loanDue(500_000, [], "2030-01-01")).toBe(0);
});
