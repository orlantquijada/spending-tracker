# Budgets

Sets a spending limit for a category or sub-category, and shows what's left.

## Sub-features

- See each budget's amount left or over, with ones that share dates together under a total.
- Add one that repeats weekly, monthly, or every set number of days, weeks, or months.
- Open one to see its transactions, and go back to earlier periods.
- Change its limit and period, or delete it.

## How to get to it

- Choose `Budgets` on [Home](home.md): `/budgets`. Then `Add budget`: `/budgets/new`.
- Choose a budget, there or in [To do](to-do.md): `/budgets/$id`. On web, the address keeps the period, such as `?day=2026-12-26`. Then `Edit budget`: `/budgets/$id/edit`.

## Driving it

- **New person.** Home's row says `Set a limit for a category`. `Budgets` has only an `Add budget` button under its text.
- **Add.** Choose `Choose a category`, then a category. Its row shows the name. Choose a sub-category to count only that. `This period` shows the dates the choices give. `Counts from` can be a later date: on Dec 27, 2026, a monthly budget from Jan 15, 2027 shows `Dec 15 – Jan 14, 2027`. After `Save`, the list shows the budget with what's already spent.
- **Totals.** Add monthly budgets for `Food` and `Food: Coffee`. The total over them counts only Food's. A weekly budget sits in its own group.
- **Over.** Spend more than the limit. The row says `₱80.50 over` in red, and Home says `1 over`.
- **Earlier periods.** Open a budget, then `Previous period`. The amounts and transactions change. On web, open a transaction and choose `Close`: the same period shows.
- **One each.** Add a second budget for the same category. A message says `Food already has a budget`.
- **Delete.** Choose `Delete this budget`, then `Delete`. The list shows without it, and its transactions stay.
- **Saved data.** `query budgets:list '{"today":"2026-12-27"}'` returns `spent` and `amount` in centavos.

## Gotchas

- A sub-category's budget reads `Food: Lunch`.
