import { useQueries } from "convex/react";
import { useMemo } from "react";
import { api } from "@/convex/_generated/api";
import { addMonths, dayInMonth } from "./dates";
import type { ListRow } from "./transactions";

// What the Stats tab works out. It reads what Home and Transactions read, so
// the same month always shows the same total.

/** The month in weeks from Sunday to Saturday. Days outside it are missing. */
export function weeksOf(month: string) {
  const blanks = new Date(`${month}-01`).getUTCDay();
  const [year, number] = month.split("-").map(Number);
  const count = Number(dayInMonth(year, number, 31).slice(8));
  return Array.from({ length: Math.ceil((blanks + count) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (__, weekday) => {
      const day = week * 7 + weekday - blanks + 1;
      return day > 0 && day <= count
        ? `${month}-${String(day).padStart(2, "0")}`
        : undefined;
    })
  );
}

export interface DaySums {
  income: number;
  spending: number;
}

/** What came in and went out on each day, and in all of them. Both are
 * positive. Transfers and corrections don't count. */
export function sumDays(rows: ListRow[]) {
  const days = new Map<string, DaySums>();
  const total: DaySums = { income: 0, spending: 0 };
  for (const row of rows) {
    if ("categoryId" in row) {
      const day = days.get(row.date) ?? { income: 0, spending: 0 };
      const amount = row.kind === "spending" ? 0 - row.amount : row.amount;
      day[row.kind] += amount;
      total[row.kind] += amount;
      days.set(row.date, day);
    }
  }
  return { days, total };
}

const TREND_MONTHS = 6;

/** What each of the last six months adds up to, ending with `month`. Undefined
 * while any of them loads. */
export function useTrend(month: string, kind: keyof DaySums) {
  const months = useMemo(
    () =>
      Array.from({ length: TREND_MONTHS }, (_, i) =>
        addMonths(month, i + 1 - TREND_MONTHS)
      ),
    [month]
  );
  const results = useQueries(
    useMemo(
      () =>
        Object.fromEntries(
          months.map((each) => [
            each,
            { args: { month: each }, query: api.transactions.summary },
          ])
        ),
      [months]
    )
  );
  const loaded = months.every((each) => Array.isArray(results[each]));
  return loaded
    ? months.map((each) => ({
        amount: (results[each] as { amount: number; kind: string }[])
          .filter((sum) => sum.kind === kind)
          .reduce((all, { amount }) => all + amount, 0),
        month: each,
      }))
    : undefined;
}
