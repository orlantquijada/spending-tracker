// How both apps write amounts and dates. Hermes and browsers share Intl.

const whole = new Intl.NumberFormat("en-PH");
const exact = new Intl.NumberFormat("en-PH", { minimumFractionDigits: 2 });

/** 845050 → "₱8,450.50", and 845000 → "₱8,450". */
export function formatPeso(centavos: number) {
  const pesos = Math.abs(centavos) / 100;
  const digits = (centavos % 100 === 0 ? whole : exact).format(pesos);
  return `${centavos < 0 ? "−" : ""}₱${digits}`;
}

/** To the nearest peso, where centavos don't fit. */
export const formatWhole = (centavos: number) =>
  formatPeso(Math.round(centavos / 100) * 100);

/** Short enough for a small space, with no sign: 1250000 → "12.5K". */
export function formatCompact(centavos: number) {
  const pesos = Math.round(centavos / 100);
  if (pesos < 10_000) {
    return whole.format(pesos);
  }
  const [size, unit] = pesos < 999_500 ? [1000, "K"] : [1_000_000, "M"];
  const short = pesos / size;
  return `${Number(short.toFixed(short < 99.95 ? 1 : 0))}${unit}`;
}

// Commas only between thousands: "10,50" from another country's keyboard would
// otherwise read as 1,050.
const MONEY =
  /^(?<sign>-?)(?<pesos>\d{1,3}(?:,\d{3})+|\d*)(?:\.(?<cents>\d{0,2}))?$/u;

/** A typed amount in whole centavos, or undefined when it isn't one. */
export function parsePeso(text: string) {
  const typed = text.replace(/[\s₱]/gu, "").replace("−", "-");
  const { cents = "", pesos = "", sign } = MONEY.exec(typed)?.groups ?? {};
  if (!(pesos || cents)) {
    return;
  }
  const centavos =
    Number(pesos.replaceAll(",", "")) * 100 + Number(cents.padEnd(2, "0"));
  if (!Number.isSafeInteger(centavos)) {
    return;
  }
  return sign && centavos > 0 ? -centavos : centavos;
}

/** A saved amount as someone would type it: 845050 → "8450.50". */
export const toTyped = (centavos: number) =>
  (centavos / 100).toFixed(centavos % 100 === 0 ? 0 : 2);

const DAY_MS = 24 * 60 * 60 * 1000;
const intl = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
const day = intl({ day: "numeric", month: "short" });
const dayYear = intl({ day: "numeric", month: "short", year: "numeric" });
const weekday = intl({ weekday: "short" });
const monthName = intl({ month: "long" });
const monthShort = intl({ month: "short" });
const monthYear = intl({ month: "long", year: "numeric" });

export const dayBefore = (date: string) =>
  new Date(Date.parse(date) - DAY_MS).toISOString().slice(0, 10);

/** "Jan 15", with the year when it isn't this one. */
export const formatDate = (date: string, today: string) =>
  (date.slice(0, 4) === today.slice(0, 4) ? day : dayYear).format(
    Date.parse(date)
  );

/** "December", with the year when it isn't this one. */
export const formatMonth = (month: string, today: string) =>
  (month.slice(0, 4) === today.slice(0, 4) ? monthName : monthYear).format(
    Date.parse(`${month}-01`)
  );

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "Dec". */
export const formatMonthShort = (month: string) =>
  monthShort.format(Date.parse(`${month}-01`));

/** "Today", "Yesterday", or "Mon, Dec 21". */
export function formatDay(date: string, today: string) {
  if (date === today) {
    return "Today";
  }
  return date === dayBefore(today)
    ? "Yesterday"
    : `${weekday.format(Date.parse(date))}, ${formatDate(date, today)}`;
}

/** An amount that shows its direction: "+₱500" or "−₱500". */
export const formatChange = (centavos: number) =>
  `${centavos > 0 ? "+" : ""}${formatPeso(centavos)}`;
