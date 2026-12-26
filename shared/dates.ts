// Dates are "YYYY-MM-DD" strings, so they compare correctly as strings.
// Math runs in UTC on the calendar day alone, so no timezone can shift it.

const DAY_MS = 24 * 60 * 60 * 1000;
// Manila is UTC+8 all year.
const MANILA_MS = 8 * 60 * 60 * 1000;

export interface Every {
  count: number;
  unit: "day" | "month" | "week";
}

const toDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Today in Manila, or the day there at another moment. */
export const today = (ms = Date.now()) => toDate(ms + MANILA_MS);

export const dayAfter = (date: string) => toDate(Date.parse(date) + DAY_MS);

const WRITTEN = /^[1-9]\d{3}-\d{2}-\d{2}$/u;

/** True for a real calendar day written as "YYYY-MM-DD", from the year 1000. */
export function isDate(value: string) {
  const ms = Date.parse(value);
  return WRITTEN.test(value) && !Number.isNaN(ms) && toDate(ms) === value;
}

const parts = (date: string) => date.split("-").map(Number);

/** Day `day` of a month, or its last day when the month is shorter. */
export function dayInMonth(year: number, month: number, day: number) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return toDate(Date.UTC(year, month - 1, Math.min(day, last)));
}

/** The month `count` after "YYYY-MM". */
export function addMonths(month: string, count: number) {
  const [year, start] = parts(month);
  return dayInMonth(year, start + count, 1).slice(0, 7);
}

/** Whole months from one date to another. One from the 31st is up on a shorter
 * month's last day. */
export function monthsSince(start: string, day: string) {
  const [year, month, startDay] = parts(start);
  const [toYear, toMonth] = parts(day);
  const months = (toYear - year) * 12 + toMonth - month;
  return dayInMonth(toYear, toMonth, startDay) > day ? months - 1 : months;
}

/** The last repeat of `start` up to a date, and the one after it. Counting from
 * `start` each time means one that began on the 31st returns to it after a
 * short month. Also counts back, to dates before `start`. */
function repeatsAround(start: string, { count, unit }: Every, day: string) {
  if (unit === "month") {
    const [year, month, startDay] = parts(start);
    const months = Math.floor(monthsSince(start, day) / count) * count;
    const at = (after: number) =>
      dayInMonth(year, month + months + after, startDay);
    return [at(0), at(count)];
  }
  const step = (unit === "week" ? count * 7 : count) * DAY_MS;
  const from = Date.parse(start);
  const last = from + Math.floor((Date.parse(day) - from) / step) * step;
  return [toDate(last), toDate(last + step)];
}

/** The first repeat of `start` after a date. */
export const nextRepeat = (start: string, every: Every, after: string) =>
  after < start ? start : repeatsAround(start, every, after)[1];

/** The first and last day of the period a day is in. */
export function periodOf(start: string, every: Every, day: string) {
  const [from, next] = repeatsAround(start, every, day);
  return { from, to: toDate(Date.parse(next) - DAY_MS) };
}
