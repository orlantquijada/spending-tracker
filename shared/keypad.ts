import { parsePeso } from "./format";

// The entry keypad: what each key types, and what the typed math adds up to.

export const OPERATORS = ["+", "−", "×", "÷"] as const;
export const KEYS = [
  ...["7", "8", "9", "back"],
  ...["4", "5", "6"],
  ...["1", "2", "3"],
  ...[".", "0", "00"],
] as const;

export type Key = (typeof KEYS)[number] | (typeof OPERATORS)[number];

/** Read aloud for keys that aren't digits. */
export const KEY_LABELS: Partial<Record<Key, string>> = {
  "+": "Plus",
  ".": "Decimal point",
  back: "Backspace",
  "×": "Times",
  "÷": "Divided by",
  "−": "Minus",
};

const isOperator = (key: string) => OPERATORS.some((op) => op === key);
/** A part without the operator before it. */
const digitsOf = (part: string) =>
  isOperator(part.slice(0, 1)) ? part.slice(1) : part;

const NUMBER = /^\d{1,9}(?:\.\d{0,2})?$/u;
const LEADING_ZEROS = /^0+(?=\d)/u;
// Each splits before its operators, so a part keeps its own.
const TERMS = /(?=[+−])/u;
const FACTORS = /(?=[×÷])/u;
const MATH = /\d[+−×÷]\d/u;
const MAX_LENGTH = 40;

/** The typed math after one more key. A key that makes no sense is ignored. */
export function pressKey(value: string, key: Key) {
  if (key === "back") {
    return value.slice(0, -1);
  }
  const start = Math.max(...OPERATORS.map((op) => value.lastIndexOf(op))) + 1;
  const before = value.slice(0, start);
  const number = value.slice(start);
  if (isOperator(key)) {
    // A second operator replaces the first.
    return number || !before
      ? number &&
          `${before}${number.endsWith(".") ? number.slice(0, -1) : number}${key}`
      : `${before.slice(0, -1)}${key}`;
  }
  const typed = number || (key === "." ? "0" : "");
  // No "05" or "000".
  const next = `${typed}${key}`.replace(LEADING_ZEROS, "");
  return NUMBER.test(next) && before.length + next.length <= MAX_LENGTH
    ? before + next
    : value;
}

/** Whole centavos, or undefined when there's nothing to work out. A trailing
 * operator is ignored, so there's a result while typing. Fractions stay exact
 * until one final rounding: 100÷3×3 is 100. */
export function evaluate(value: string) {
  const typed = isOperator(value.slice(-1)) ? value.slice(0, -1) : value;
  let top = BigInt(0);
  let bottom = BigInt(1);
  for (const term of typed.split(TERMS)) {
    let up = BigInt(term.startsWith("−") ? -1 : 1);
    let down = BigInt(1);
    for (const part of digitsOf(term).split(FACTORS)) {
      const centavos = parsePeso(digitsOf(part));
      if (centavos === undefined || (part.startsWith("÷") && centavos === 0)) {
        return;
      }
      if (part.startsWith("÷")) {
        up *= BigInt(100);
        down *= BigInt(centavos);
      } else {
        up *= BigInt(centavos);
        down *= BigInt(100);
      }
    }
    top = top * down + up * bottom;
    bottom *= down;
  }
  const positive = top < 0 ? -top : top;
  const two = BigInt(2);
  const rounded = Number((positive * BigInt(200) + bottom) / (bottom * two));
  if (!Number.isSafeInteger(rounded)) {
    return;
  }
  return top < 0 ? 0 - rounded : rounded;
}

/** True once there's math to show a result for. */
export const hasMath = (value: string) => MATH.test(value);

const grouped = new Intl.NumberFormat("en-PH");

/** The typed math with commas: "₱1,250" or "1,250 + 75". */
export function formatTyped(value: string) {
  const text = value
    .replace(/\d+/gu, (digits, at: number) =>
      value[at - 1] === "." ? digits : grouped.format(Number(digits))
    )
    .replace(/[+−×÷]/gu, " $& ")
    .trimEnd();
  return OPERATORS.some((op) => value.includes(op)) ? text : `₱${text || "0"}`;
}

/** The typed math, one character at a time, for the rolling digits. A key says
 * what the character is and how many come before it, not counting commas, so
 * only the ones that change roll when "1,250" becomes "12,500". */
export function typedGlyphs(value: string) {
  let before = 0;
  return [...formatTyped(value).replaceAll(" ", "")].map((char) => {
    const glyph = {
      char,
      first: before === 0,
      key: `${char}${before}`,
      operator: isOperator(char),
    };
    if (char !== "₱" && char !== ",") {
      before += 1;
    }
    return glyph;
  });
}
