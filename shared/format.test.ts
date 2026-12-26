import { expect, test } from "bun:test";
import { formatDay, parsePeso } from "./format";

test("typed amounts become exact centavos, or nothing", () => {
  expect(parsePeso("₱1,234.5")).toBe(123_450);
  expect(parsePeso(".07")).toBe(7);
  expect(parsePeso("-20")).toBe(-2000);
  // 1.15 * 100 is 114.99999999999999 as a float.
  expect(parsePeso("1.15")).toBe(115);
  for (const bad of ["", ".", "-", "1.234", "1-2", "4+7", "1.2.3", "₱"]) {
    expect(parsePeso(bad)).toBeUndefined();
  }
});

test("days read naturally across a new year", () => {
  expect(formatDay("2026-12-31", "2027-01-01")).toBe("Yesterday");
  expect(formatDay("2026-12-25", "2027-01-01")).toBe("Fri, Dec 25, 2026");
});
