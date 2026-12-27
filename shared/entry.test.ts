import { expect, test } from "bun:test";
import { shownAccounts, usualAccountId } from "./entry";

const used = (...rows: string[]) =>
  rows.map((row) => {
    const [accountId, categoryId, subcategoryId] = row.split(" ");
    return { accountId, categoryId, subcategoryId };
  });

test("an entry starts on the account its sub-category usually uses", () => {
  // Newest first.
  const recent = used(
    "card food lunch",
    "gcash food delivery",
    "cash food lunch",
    "gcash food delivery",
    "cash food lunch",
    "bank home rent"
  );
  const start = (categoryId: string, subcategoryId?: string) =>
    usualAccountId(recent, { categoryId, subcategoryId });
  // One lunch on the card doesn't change the habit.
  expect(start("food", "lunch")).toBe("cash");
  expect(start("food", "delivery")).toBe("gcash");
  // Never logged, so it goes by the category.
  expect(start("food", "coffee")).toBe("card");
  expect(start("gifts")).toBeUndefined();
});

test("the form shows the most used accounts that fit, always in the same order", () => {
  const long = "Metrobank Titanium Mastercard";
  const account = (name: string) => ({ _id: name, name });
  const bank = account("BPI Savings");
  const cash = account("Wallet");
  const metro = account(long);
  const open = [bank, account("Visa"), cash, account("GCash"), metro];
  const recent = ["GCash", "Wallet", "GCash", "Visa"].map((accountId) => ({
    accountId,
  }));
  const names = (chosen?: typeof bank) =>
    shownAccounts(open, recent, chosen).map(({ name }) => name);
  expect(names(cash)).toEqual(["Visa", "Wallet", "GCash"]);
  expect(names(bank)).toEqual(["BPI Savings", "Visa", "GCash"]);
  // Nothing else fits beside it.
  expect(names(metro)).toEqual([long]);
  // Editing an entry on an archived account.
  expect(names(account("Old"))).toEqual(["Visa", "GCash", "Old"]);
});
