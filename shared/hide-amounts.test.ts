import { expect, test } from "bun:test";
import { formatChange, formatCompact, formatPeso } from "./format";
import { hideMoney } from "./hide-amounts";

test("hides every digit of an amount and keeps the words around it", () => {
  expect(hideMoney(`${formatPeso(3333)} left, then ${formatPeso(3334)}.`)).toBe(
    "₱••• left, then ₱•••."
  );
  expect(hideMoney(`${formatPeso(123_456_700)}, due Jan 15`)).toBe(
    "₱•••, due Jan 15"
  );
  expect(hideMoney(formatChange(-50))).toBe("−₱•••");
  expect(hideMoney(`₱${formatCompact(1_250_000)}`)).toBe("₱•••");
  expect(hideMoney("Unit 5, 12 payments")).toBe("Unit 5, 12 payments");
});
