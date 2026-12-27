import { useQueries } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useMemo } from "react";
import { api } from "@/convex/_generated/api";
import { addMonths, dayInMonth, parts } from "./dates";
import { formatDate, formatPeso } from "./format";
import type { ListRow } from "./transactions";

// What the Stats tab works out. It reads what Home and Transactions read, so
// the same month always shows the same total.

/** The month in weeks from Sunday to Saturday. Days outside it are missing. */
export function weeksOf(month: string) {
  const blanks = new Date(`${month}-01`).getUTCDay();
  const { month: number, year } = parts(month);
  const count = parts(dayInMonth(year, number, 31)).day;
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

/** "Dec 5, earned ₱100, spent ₱20", for a screen reader. */
export const dayLabel = (
  date: string,
  { income, spending }: DaySums,
  today: string
) =>
  [
    formatDate(date, today),
    income > 0 && `earned ${formatPeso(income)}`,
    spending > 0 && `spent ${formatPeso(spending)}`,
  ]
    .filter(Boolean)
    .join(", ");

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
  // The same list until something in it changes, so `useLatest` can keep it.
  return useMemo(() => {
    const trend: { amount: number; month: string }[] = [];
    for (const each of months) {
      // Convex can't tell what each of these returns.
      const sums:
        | Error
        | FunctionReturnType<typeof api.transactions.summary>
        | undefined = results[each];
      if (!Array.isArray(sums)) {
        return;
      }
      const amount = sums
        .filter((sum) => sum.kind === kind)
        .reduce((all, sum) => all + sum.amount, 0);
      trend.push({ amount, month: each });
    }
    return trend;
  }, [kind, months, results]);
}
