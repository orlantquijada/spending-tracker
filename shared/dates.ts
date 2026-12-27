// Dates are "YYYY-MM-DD" strings, so they compare correctly as strings.
// Math runs in UTC on the calendar day alone, so no timezone can shift it.

export const DAY_MS = 24 * 60 * 60 * 1000;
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

export const dayBefore = (date: string) => toDate(Date.parse(date) - DAY_MS);

const WRITTEN = /^[1-9]\d{3}-\d{2}-\d{2}$/u;

/** True for a real calendar day written as "YYYY-MM-DD", from the year 1000. */
export function isDate(value: string) {
  const ms = Date.parse(value);
  return WRITTEN.test(value) && !Number.isNaN(ms) && toDate(ms) === value;
}

/** The numbers in "YYYY-MM-DD". The day is 1 for "YYYY-MM". */
export function parts(date: string) {
  const [year = Number.NaN, month = Number.NaN, day = 1] = date
    .split("-")
    .map(Number);
  return { day, month, year };
}

/** Day `day` of a month, or its last day when the month is shorter. */
export function dayInMonth(year: number, month: number, day: number) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return toDate(Date.UTC(year, month - 1, Math.min(day, last)));
}

/** The month `count` after "YYYY-MM". */
export function addMonths(month: string, count: number) {
  const from = parts(month);
  return dayInMonth(from.year, from.month + count, 1).slice(0, 7);
}

/** Whole months from one date to another. One from the 31st is up on a shorter
 * month's last day. */
export function monthsSince(start: string, day: string) {
  const from = parts(start);
  const to = parts(day);
  const months = (to.year - from.year) * 12 + to.month - from.month;
  return dayInMonth(to.year, to.month, from.day) > day ? months - 1 : months;
}

/** The last repeat of `start` up to a date, and the one after it. Counting from
 * `start` each time means one that began on the 31st returns to it after a
 * short month. Also counts back, to dates before `start`. */
function repeatsAround(start: string, { count, unit }: Every, day: string) {
  if (unit === "month") {
    const from = parts(start);
    const months = Math.floor(monthsSince(start, day) / count) * count;
    const at = (after: number) =>
      dayInMonth(from.year, from.month + months + after, from.day);
    return { last: at(0), next: at(count) };
  }
  const step = (unit === "week" ? count * 7 : count) * DAY_MS;
  const from = Date.parse(start);
  const last = from + Math.floor((Date.parse(day) - from) / step) * step;
  return { last: toDate(last), next: toDate(last + step) };
}

/** The first repeat of `start` after a date. */
export const nextRepeat = (start: string, every: Every, after: string) =>
  after < start ? start : repeatsAround(start, every, after).next;

/** The first and last day of the period a day is in. */
export function periodOf(start: string, every: Every, day: string) {
  const { last, next } = repeatsAround(start, every, day);
  return { from: last, to: dayBefore(next) };
}
