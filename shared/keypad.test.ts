import { expect, test } from "bun:test";
import type { Key } from "./keypad";
import { evaluate, pressKey, typedGlyphs } from "./keypad";

const type = (...keys: Key[]) => keys.reduce(pressKey, "");

test("typed math gives exact centavos, rounded once", () => {
  const results = {
    "0.1+0.2": 30,
    "1.15×3": 345,
    "10+5×2−1": 1900,
    "100÷3": 3333,
    "100÷3×3": 10_000,
    // Half a centavo rounds up.
    "0.25÷2": 13,
    "5+": 500,
    "5−8": -300,
    "7÷0": undefined,
    "": undefined,
    "999999999×999999999": undefined,
  };
  for (const [typed, centavos] of Object.entries(results)) {
    expect([typed, evaluate(typed)]).toEqual([typed, centavos]);
  }
});

test("keys can't type an amount that means something else", () => {
  expect(type("0", "0", "5", ".", ".", "5", "00", "0", "9")).toBe("5.50");
  expect(type("+", "4", ".", "+", "×", "7")).toBe("4×7");
  expect(type("00", ".", "5", "back", "back")).toBe("0");
});

test("only the characters that change roll", () => {
  const added = (from: string, to: string) => {
    const old = new Set(typedGlyphs(from).map(({ key }) => key));
    const next = typedGlyphs(to);
    // Two with the same key would move as one.
    expect(new Set(next.map(({ key }) => key)).size).toBe(next.length);
    return next.filter(({ key }) => !old.has(key)).map(({ char }) => char);
  };
  expect(added("125", "1250")).toEqual([",", "0"]);
  expect(added("1250", "12500")).toEqual([",", "0"]);
  expect(added("11", "111")).toEqual(["1"]);
  expect(added("1250", "1250+")).toEqual(["+"]);
  expect(added("1250+1250", "1250+12500")).toEqual([",", "0"]);
});
