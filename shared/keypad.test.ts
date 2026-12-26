import { expect, test } from "bun:test";
import type { Key } from "./keypad";
import { evaluate, pressKey } from "./keypad";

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
