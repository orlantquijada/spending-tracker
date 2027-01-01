import { expect, test } from "bun:test";
import { toCsv } from "./csv";

test("the export survives odd text, and only text can't be a formula", () => {
  const accounts = [
    { _id: "bank", name: 'BPI, "main"', type: "debit" as const },
    { _id: "cash", name: "-Cash", type: "cash" as const },
    { _id: "trip", name: "Trip", type: "goal" as const },
  ];
  const categories = [
    { _id: "food", name: "Food" },
    { _id: "snack", name: "Piña" },
  ];
  const text = toCsv(
    [
      {
        _id: "1",
        accountId: "bank",
        amount: -123_456_705,
        categoryId: "food",
        date: "2027-01-09",
        kind: "spending",
        note: "₱5 =off\nthen more",
        subcategoryId: "snack",
      },
      {
        _id: "2",
        accountId: "bank",
        amount: -5,
        date: "2027-01-10",
        kind: "transfer",
        note: '=HYPERLINK("x")',
        otherAccountId: "cash",
      },
      {
        _id: "3",
        accountId: "cash",
        amount: 700,
        date: "2027-01-10",
        kind: "adjustment",
        oldBalance: 0,
      },
      // Still in the bank too, so it needs its own type to leave out.
      {
        _id: "4",
        accountId: "trip",
        amount: 300,
        date: "2027-01-10",
        kind: "transfer",
        otherAccountId: "cash",
      },
    ],
    accounts,
    categories
  );
  expect(text.split("\r\n")).toEqual([
    "\uFEFFDate,Type,Amount,Category,Sub-category,Account,Other account,Note",
    '2027-01-09,Spending,-1234567.05,"Food","Piña","BPI, ""main""","","₱5 =off\nthen more"',
    `2027-01-10,Transfer,-0.05,"","","BPI, ""main""","'-Cash","'=HYPERLINK(""x"")"`,
    `2027-01-10,Adjustment,7.00,"","","'-Cash","",""`,
    `2027-01-10,Set aside,3.00,"","","Trip","'-Cash",""`,
    "",
  ]);
});
