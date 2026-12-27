# Stats

Shows a month on a calendar, how it compares with the five before it, and where the money went.

## Sub-features

- See the month's spending and income, in total and for each day.
- Choose a day to see its transactions, and open one to fix it.
- Go back to earlier months.
- Compare six months of spending, or of income.
- See each category's and account's share of the month, and open a row for the other way.

## How to get to it

- Choose the `Stats` tab: `/stats`. On web, the address keeps the view, such as `/stats?month=2026-11&day=2026-11-10&kind=income`.

## Driving it

- **Totals.** `Spent` and `Earned` match `query transactions:summary '{"month":"2026-12"}'`, Home, and the days added up.
- **A day.** Each day's label has its exact amounts, such as `Dec 15, earned ₱45,000, spent ₱99.50`. Choose it. Its transactions show under the calendar. Choose it again to hide them. A day with none says `Nothing logged that day.` Later days are disabled.
- **Open and return.** Choose a transaction, then `Close`. The same day is still chosen.
- **Six months.** The last column is the month in the title. On web, point at a column for the exact amount.
- **Another month.** Choose `Previous month`. The old columns and shares stay until the new month's load. The columns and `Top categories` always show up together.
- **Shares.** The amounts under `Top categories` and `Spent from` each add up to `Spent`. Open a row, then a row inside it: [Transactions](transactions.md) opens with that month, category, and account.
- **Income.** Choose `Income`. The columns and shares change, and the calendar stays the same.
- **Nothing yet.** A new person sees an empty calendar, no columns, and `Nothing spent this month.`

## Gotchas

- The calendar and the columns round amounts, such as `12.5K`. Check exact amounts in the labels.
- Transfers and balance corrections don't count. A day with only a transfer looks empty, but choosing it shows the transfer.
- `Income` and `Spending` are also on Home.
