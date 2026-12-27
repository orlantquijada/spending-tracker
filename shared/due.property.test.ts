import { expect, test } from "bun:test";
import {
  array,
  assert,
  constantFrom,
  integer,
  property,
  record,
} from "fast-check";
import { isDate, nextRepeat, periodOf } from "./dates";
import type { Change } from "./due";
import { lastStatement, statementDue } from "./due";

// Each property compares the code with a slower, simpler way to get the answer.

const DAY_MS = 86_400_000;
const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
const dayOf = (date: string) => Number(date.slice(8));

/** True on day 31, or on the last day of a month without one. */
const isDay = (date: string, day: number) =>
  dayOf(date) === day || (dayOf(date) < day && dayOf(addDays(date, 1)) === 1);

/** The first date that passes, walking one day at a time. */
function walk(date: string, step: 1 | -1, passes: (date: string) => boolean) {
  let found = addDays(date, step);
  while (!passes(found)) {
    found = addDays(found, step);
  }
  return found;
}

const anyDate = integer({ max: 3000, min: 0 }).map((days) =>
  addDays("2026-01-01", days)
);
const anyDay = integer({ max: 31, min: 1 });

test("repeats and periods start on real days that fit their rule", async () => {
  const every = record({
    count: integer({ max: 14, min: 1 }),
    unit: constantFrom("day", "week", "month"),
  });
  await assert(
    property(anyDate, every, anyDate, (start, { count, unit }, after) => {
      const fits = (date: string) => {
        if (unit === "month") {
          const monthOf = (d: string) =>
            Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7));
          const months = monthOf(date) - monthOf(start);
          return months % count === 0 && isDay(date, dayOf(start));
        }
        const days = (Date.parse(date) - Date.parse(start)) / DAY_MS;
        return days % (unit === "week" ? count * 7 : count) === 0;
      };
      const next = nextRepeat(start, { count, unit }, after);
      expect(isDate(next)).toBe(true);
      expect(next).toBe(walk(after, 1, (date) => date >= start && fits(date)));
      // A budget's period runs from one of those days to the eve of the next,
      // even before the first one.
      expect(periodOf(start, { count, unit }, after)).toEqual({
        from: walk(addDays(after, 1), -1, fits),
        to: addDays(walk(after, 1, fits), -1),
      });
    })
  );
});

test("a statement closes on the last closing day, and is due after it", async () => {
  await assert(
    property(anyDay, anyDay, anyDate, (dueDay, statementDay, today) => {
      const closedOn = walk(today, -1, (date) => isDay(date, statementDay));
      const dueOn = walk(closedOn, 1, (date) => isDay(date, dueDay));
      expect(lastStatement({ dueDay, statementDay }, today)).toEqual({
        closedOn,
        dueOn,
      });
    })
  );
});

const amount = integer({ max: 9, min: 1 });
const KINDS = {
  "cash advance": "transfer",
  payment: "transfer",
  purchase: "spending",
  refund: "income",
} as const;
const change = record({
  amount,
  type: constantFrom("purchase", "cash advance", "refund", "payment"),
}).map(
  (event): Change => ({
    amount:
      event.type === "refund" || event.type === "payment"
        ? event.amount
        : -event.amount,
    kind: KINDS[event.type],
  })
);
const total = (changes: Change[]) =>
  changes.reduce((sum, row) => sum + row.amount, 0);

/** What a bank still wants for a statement, replaying the card day by day. */
function reallyDue(closed: number, since: Change[]) {
  let owed = closed;
  let due = Math.max(0, closed);
  for (const { amount: moved, kind } of since) {
    owed -= moved;
    if (kind === "transfer" && moved > 0) {
      due = Math.max(0, due - moved);
    }
    if (owed <= 0) {
      due = 0;
    }
  }
  return Math.min(due, Math.max(0, owed));
}

test("with a complete log, a statement asks for exactly what's owed", async () => {
  await assert(
    property(
      integer({ max: 20, min: -5 }),
      array(change, { maxLength: 8 }),
      integer({ max: 20, min: 0 }),
      (closed, since, minimum) => {
        const due = (bank?: { minimum: number }) =>
          statementDue(total(since) - closed, since, bank).full;
        expect(due()).toBe(reallyDue(closed, since));
        // The bank's minimum proves at least that much was owed.
        const known = Math.max(closed, minimum);
        expect(due({ minimum })).toBe(reallyDue(known, since));
      }
    )
  );
});

test("one entry missing from the log never makes a statement too low", async () => {
  await assert(
    property(
      integer({ max: 20, min: 0 }),
      array(change, { maxLength: 8 }),
      change,
      integer({ max: 8, min: -1 }),
      integer({ max: 8, min: 0 }),
      (closed, logged, missing, at, wait) => {
        // The missing entry happens before closing when `at` is -1. Then the
        // person corrects the balance `wait` entries later.
        const real = at < 0 ? logged : logged.toSpliced(at, 0, missing);
        const reallyClosed = at < 0 ? closed - missing.amount : closed;
        const since = logged.toSpliced(Math.max(at, 0) + wait, 0, {
          amount: missing.amount,
          kind: "adjustment",
        });
        const balance = total(since) - closed;
        expect(balance).toBe(total(real) - reallyClosed);
        const { full } = statementDue(balance, since);
        expect(full).toBeGreaterThanOrEqual(reallyDue(reallyClosed, real));
        expect(full).toBeLessThanOrEqual(Math.max(0, -balance));
      }
    )
  );
});
