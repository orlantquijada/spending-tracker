// Dates are "YYYY-MM-DD" strings, so they compare correctly as strings.
// Math runs in UTC on the calendar day alone, so no timezone can shift it.

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Every {
  count: number;
  unit: "day" | "month" | "week";
}

const parts = (date: string) => date.split("-").map(Number);

/** Day `day` of a month, or its last day when the month is shorter. */
export function dayInMonth(year: number, month: number, day: number) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1, Math.min(day, last)))
    .toISOString()
    .slice(0, 10);
}

/** The first repeat of `start` after a date. Counting from `start` each time
 * means one that began on the 31st returns to it after a short month. */
export function nextRepeat(
  start: string,
  { count, unit }: Every,
  after: string
) {
  if (after < start) {
    return start;
  }
  if (unit === "month") {
    const [year, month, day] = parts(start);
    const [toYear, toMonth] = parts(after);
    const passed = (toYear - year) * 12 + toMonth - month;
    const months = Math.floor(passed / count) * count;
    const date = dayInMonth(year, month + months, day);
    return date > after ? date : dayInMonth(year, month + months + count, day);
  }
  const step = (unit === "week" ? count * 7 : count) * DAY_MS;
  const from = Date.parse(start);
  const times = Math.floor((Date.parse(after) - from) / step) + 1;
  return new Date(from + times * step).toISOString().slice(0, 10);
}
