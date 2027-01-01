# Transactions

Lists what was logged, newest first, and finds one to fix.

## Sub-features

- See what the month's rows spent, at the top. Filters change it. It hides while searching, which stops at 100 matches.
- See a month's transactions by day, with a total for each day that has more than one. Each row shows its account under the title.
- Go back to earlier months.
- Filter by category, by account, or both.
- Search notes, categories, sub-categories, and accounts in every month.
- Edit or delete an entry or a transfer.

## How to get to it

- Choose the `Transactions` tab: `/transactions`. On web, the address keeps the view, such as `/transactions?month=2026-11&text=coffee`.
- A row inside an account or category under `Where it went` on Home. It opens with that month, category, and account.
- Any transaction in the list: `/transactions/$id`.

## Driving it

- **Filter.** Choose `Account`, then GCash. Only its rows show. The button now says `GCash`, and choosing it again clears the filter. `Category` works the same way.
- **Search.** Type `coffee` in `Search`. The title changes to `All months`, and the rows match by note, category, or account. Choose an account to narrow it down. `Clear search` goes back to the month.
- **Open and return.** Choose a row, then `Close`. The search and filters are still there.
- **Edit and delete.** As in [Quick entry](entry.md) and [Transfers](transfers.md).
- **Nothing found.** Search `zzzz`: `Nothing matches.` Go back to a month before the first entry: `Nothing logged this month.`
- **Saved data.** `query transactions:list '{"month":"2026-12"}'` and `query transactions:search '{"text":"coffee"}'`.

## Gotchas

- `Account` also matches the `Accounts` tab, unless you match the whole name.
- A transfer shows once, as money out. Filter by the receiving account to see its other side. Money for a goal has only the goal's side: `Set aside in` or `Taken out to` the account.
- Balance corrections show only when filtered by account, and don't open.
- Search returns the newest 100 matches.
